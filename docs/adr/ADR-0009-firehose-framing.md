---
id: docs.adr.0009
title: "Firehose framing: JSON text frames over WebSocket (v0 envelope)"
class: adr
owner_agent: FedLead
authoring_agents: [FedLead]
reviewing_agents: [Verifier, SREEng]
human_signoff: null
version: 0.1.0
status: accepted
created_at: 2026-10-16T00:00:00Z
updated_at: 2026-12-09T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.services.federation, docs.spec.protocol, docs.adr.0002, docs.adr.0003]
citations:
  - url: https://github.com/bluesky-social/atproto/blob/main/lexicons/com/atproto/sync/subscribeRepos.json
    quote: "Repository event stream, aka Firehose endpoint. Outputs repo commits with diff data, and identity update events, for all repositories on the current server. ... Public and does not require auth; implemented by PDS and Relay."
  - url: https://atproto.com/specs/event-stream
    quote: "The initial encoding and transport scheme uses binary DRISL-CBOR encoding over WebSockets."
  - url: https://raw.githubusercontent.com/bluesky-social/jetstream-legacy/main/README.md
    quote: "Jetstream is a streaming service that consumes an ATProto com.atproto.sync.subscribeRepos stream and converts it into lightweight, friendly JSON."
  - url: https://raw.githubusercontent.com/bluesky-social/jetstream-legacy/main/README.md
    quote: "zstd compressed Jetstream messages are ~56% smaller on average than the raw JSON version of the Jetstream firehose."
  - url: https://nora.codes/post/scaling-mastodon-in-the-face-of-an-exodus/
    quote: "Users began to experience multi-hour delays in incoming federation, though outgoing federation was unaffected."
signature: unsigned (pending key setup)
---

# ADR-0009: Firehose framing — JSON text frames over WebSocket (v0)

## Context

The message plane is how Chorus SignedObjects move between PDS, relays, and
app views without O(n²) fan-out (docs.spec.services.federation). Both
migration stages include relays — P1 ships one relay (docs.spec.roadmap), P4
plural relays — so framing decisions made now bind every P1 service and must
survive the A→B transition unchanged (ADR-0002). ADR-0003 constrains us to
TypeScript-first, with Rust for hot paths later.

The reference design is atproto's firehose, `com.atproto.sync.subscribeRepos`,
which as of 2026-10-16 is "implemented by PDS and Relay" and "Public and does
not require auth" (lexicon citation). Its wire protocol is the atproto Event
Stream spec: binary DRISL-CBOR frames over WebSocket, header+payload per
frame, monotonic integer sequence numbers, cursor-based backfill windows, and
a `ConsumerTooSlow` error used when "the consumer of the stream can not keep
up with events, and a backlog gets too large" — the server drops the
connection and the client resumes from its own cursor. We adopt these
mechanics. We do not adopt atproto's payload shape: its `#commit` events
carry repository MST diffs (CAR blocks ≤ 2 MB, ≤ 200 ops) because atproto
syncs *repositories*; Chorus syncs *whole signed objects* — Video manifests,
Follow, Response, Moderation — and video bytes never ride the message plane
at all (docs.spec.protocol §5). Chorus needs the stream mechanics, not the
repo-diff machinery.

The envelope choice touches protocol.md's open canonicalization question (JCS
vs CBOR, §6.1). A CBOR envelope would force that decision now; a JSON
envelope keeps wire bytes consistent with the JCS arm and does not block the
CBOR arm.

## Decision

**WebSocket transport; JSON text frames; whole-object payloads;
atproto-style cursors, backpressure, and compaction hooks.**

1. **Transport — WebSocket (RFC 6455), `wss://` only on the public
   internet.** One connection per consumer; public read access with
   per-consumer resource limits. The v0 contract is *transport-agnostic* — an
   ordered stream of (header, payload) frames — so an HTTP/2 NDJSON stream
   variant can be added in P4 without touching the envelope. It is
   documented, not built, in P1.
2. **Encoding — JSON text frames (UTF-8, one frame per message).** Frame =
   header + payload, two JSON objects (mirroring atproto's header/payload
   framing, as JSON text instead of DRISL-CBOR).
   - Header: `{"op":1,"t":"#object"}` for messages; `{"op":-1}` + payload
     `{"error":"ConsumerTooSlow","message":…}` for errors. Consumers MUST
     ignore unknown `op`/`t` values — atproto's rule is "Clients should
     ignore frames with headers that have unknown op or t values". Invalid
     JSON is a hard error: drop the connection.
   - Error frames are terminal: the relay closes the stream after sending
     one (atproto: "Streams should be closed immediately following
     transmitting or receiving an error frame").
3. **Message types (v0 payloads).** All carry `seq` (stream position) and
   `time` (when the object was first broadcast — the author's publish time),
   making lag measurable as wall-clock − `time`:
   - `#object` — `{seq, time, object: SignedObject}`; the relay has verified
     the signature before emission. The workhorse; replaces atproto's
     `#commit` (no CAR blocks, no ops list).
   - `#identity` — `{seq, did, time, handle?}`; did:plc document/rotation
     prod for Option A.
   - `#account` — `{seq, did, time, active, status?}`; host-side status
     (`takendown | suspended | deleted | deactivated | throttled`), with the
     same host-scoped semantics as atproto's `#account` event.
   - `#sync` — `{seq, did, time, checkpoint}`; stream-level
     compaction/rebase (below). The slot is reserved now, used from P3.
   - `#info` — `{name:"OutdatedCursor", message?}`; informational, not
     persisted, carries no `seq` (atproto: "common to have an #info message
     type that is not persisted").
4. **Cursors and backfill.** Per-(relay, endpoint) sequence numbers:
   positive, monotonic, gaps allowed, JS-safe (< 2⁵³, per atproto guidance),
   durably committed before emission; servers persist no per-client state
   ("Servers persist no client state across connections"). Connect with
   `?cursor=N`: absent → live tail; future → error frame `FutureCursor` +
   close; within window → backfill then live; older than window → `#info` +
   full window; `0` → full window. Default backfill window: **7 days** —
   video-publish cadence is orders of magnitude below microblog cadence, and
   atproto frames its own window as "a reasonable time window (eg, hours or
   days)". Tune with load data; a catastrophic seq reset starts a new epoch
   well above the old head.
5. **Backpressure.** Server-side: bounded send buffer per connection; on
   overflow the relay emits `ConsumerTooSlow` and closes. The consumer
   persists its cursor locally and reconnects — no server-side client state
   means no data loss, and idempotent object ids make replay safe.
   Client-side: process-then-commit the cursor. Frame size guidance: ≤ 2 MB
   per envelope (atproto: frames "should be kept reasonably small (around a
   couple megabytes)"); oversized objects are fetched by id over HTTP
   instead. Optional `permessage-deflate`; zstd-dictionary compression is a
   later optimization — Jetstream reports zstd JSON is "~56% smaller on
   average than the raw JSON version" of its firehose.
6. **Compaction.** Two levels. Object-level `prev`-chain compaction is a
   content-model concern owned by protocol.md (§6.2); the firehose is
   chain-agnostic. Stream-level: a relay MAY emit `#sync` replacing a run of
   events with a compacted checkpoint, mirroring atproto's `#sync`, which
   "Updates the repo to a new state, without necessarily including that
   state on the firehose. Used to recover from broken commit streams, data
   loss incidents …". P1 uses whole-object events on a 7-day window and does
   not checkpoint; P3+ defines the checkpoint format.
7. **Consumers.** Server-to-server in P1 (PDSes; app views later). Browsers
   get feeds from app views, not the raw firehose (atproto: streams are
   "primarily designed for server-to-server data synchronization").

## Consequences

- TypeScript-first (ADR-0003): `ws` + `JSON.parse`; contributors debug with
  `websocat`; JSON consumers need no schema tooling. This is also the
  ecosystem's demonstrated preference: Bluesky itself operates Jetstream to
  convert the CBOR firehose into "lightweight, friendly JSON".
- If protocol.md chooses JCS canonicalization, wire bytes ≈ signed bytes for
  `#object` — verify-on-receive without re-encoding. If CBOR canonicalization
  wins in P4, a binary frame encoding is additive behind the
  transport-agnostic contract, alongside the Rust relay hot path (ADR-0003).
- JSON is larger than DAG-CBOR (~2–3× on binary-heavy fields); mitigated by
  permessage-deflate, the low event rate of video publishing, and optional
  zstd later.
- We inherit battle-tested stream semantics (cursor rules,
  `ConsumerTooSlow`, `OutdatedCursor`) instead of inventing new ones; the
  deviations are explicit: whole-object payloads, JSON text, no CAR/ops.
- The ActivityPub inbox path stays best-effort and separately measured; the
  firehose is the plane where the p95 < 5s SLO is enforceable
  (federation.md R4). Precedent for keeping the planes separate: under the
  Nov 2022 load spike a Mastodon instance showed "multi-hour delays in
  incoming federation", with Sidekiq queue latency reaching ~14 hours.

## Rejected alternatives

- **DAG-CBOR (DRISL-CBOR) binary frames over WebSocket — the atproto
  clone.** Right at atproto scale; wrong for Chorus P1: it would prematurely
  bind the open canonicalization question, raise the bar for TypeScript
  contributors, and defeat browser-side debuggability — the same friction
  that led the atproto ecosystem to build Jetstream. Adoptable later as an
  optional encoding.
- **HTTP/2 (or SSE/NDJSON) streams instead of WebSocket.** Proxy-friendlier
  in theory; in Node the HTTP/2 server-push/SSE ecosystem is weaker and
  backpressure control less standard. Not rejected permanently — the
  transport-agnostic contract keeps it a documented P4 variant.
- **Both transports from day one.** Doubles the surface and test matrix for
  negligible P1 benefit; violates the lean TypeScript-first posture.
- **Kafka or similar middleware as the message plane.** Adds an infra
  dependency and ops cost to what should be a public protocol surface. (A
  relay's internal implementation may still use a queue internally — out of
  scope.)

## Amendments on acceptance (2026-12-09)

- **Relay ↔ relay peering (R6)** is explicitly **deferred to P4**; until
  then the design assumes a single relay with the plurality metrics of
  federation.md R2 already in place to detect dominance (task T-fed-002).
- **Error frames** are bounded to ≤ 4 KB and are always terminal; consumers
  MUST treat unknown error names as `ConsumerTooSlow`-class disconnects.
- **Heartbeats:** relays MAY emit `{"op":1,"t":"#info","name":"ping"}` every
  30 s idle; consumers should not treat pings as activity for lag metrics.
- **permessage-deflate caveat:** if compression is ever enabled, it MUST NOT
  be enabled on connections carrying moderation decisions — compressed
  signed data is a BREACH-class oracle. Default stays off.
