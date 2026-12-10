---
id: docs.spec.services.federation
title: "Federation Service Spec (PDS / Relay / AppView)"
class: spec
owner_agent: FedLead
authoring_agents: [FedLead, RelayEng, AppViewEng]
reviewing_agents: [Verifier, SREEng]
human_signoff: null
version: 0.2.0
status: draft
created_at: 2025-01-01T00:00:00Z
updated_at: 2026-10-16T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.protocol, docs.adr.0002, docs.adr.0009]
citations: []
signature: unsigned (pending key setup)
---

# Federation Service Spec — draft

## Scope

The message plane: how signed objects move between actors without O(n²)
fan-out and without a single chokepoint. Video bytes never ride this plane —
the firehose carries SignedObjects (manifests, social events, moderation);
bytes flow over CAS/CDN/P2P (docs.spec.protocol §5).

## Layers

| Layer | Option A | Option B |
| --- | --- | --- |
| PDS | Instance-local storage | Dedicated personal data server; hosts signed data only (never video bytes) |
| Relay | Opt-in relay tier aggregating high-volume actors | Plural relays; signed firehose; users choose where to publish |
| AppView | Instance feeds + third-party recommenders | Plural app views; index firehose; serve feeds/search |

The firehose interface below is identical in both options — the message plane
is the A→B invariant (docs.adr.0002).

## Interfaces

- `publish(pds, SignedObject) -> ack` — idempotency keyed by object id. The
  relay verifies the author signature, assigns the next stream seq, durably
  commits, then emits. Re-publish of a known id returns the stored ack
  without re-emission.
- `firehose(relay, cursor?) -> stream<FirehoseEvent>` — signed, framed,
  backpressure-aware. v0 framing (docs.adr.0009): JSON text frames over
  WebSocket; frame = header `{op, t}` + payload
  `{seq, time, object | identity | account | sync | info}`; errors
  `FutureCursor` / `ConsumerTooSlow`; default 7-day backfill window.
  `cursor` is the last processed seq.
- `sync(pds, relay, interestSet) -> delta` — selective sync: the same
  firehose, filtered by the interest-set algorithm (Resolved decision R3).
  Returns the delta of objects ingested for local users since the last
  cursor.
- `feed(appView, userDid, algorithmId) -> [VideoId]` — with mandatory
  explanation.

## Design points

- Delivery is best-effort with idempotency keys; ordering repaired via
  `prev` chains.
- The relay verifies signatures before emission; every consumer re-verifies
  locally — relays are untrusted intermediaries.
- Relays are plural by design (Option B): if one dominates, we've rebuilt a
  platform. Dominance is now measurable, not vibes: subscription share,
  publish share, and HHI over subscription share, from signed monthly
  attestations (R2). Top re-centralization risk.
- ActivityPub interop (Option A): dual-publish a `Note` with `Video`
  attachment for Mastodon-style consumers plus a PeerTube-compatible `Video`
  activity (R5). AP is a projection of the same signed object; the firehose
  remains canonical.
- The p95 < 5s SLO lives on the relay plane; the AP inbox leg is
  best-effort with its own looser target (R4).

## Resolved decisions

**R1 — Firehose framing (decided; docs.adr.0009).** JSON text frames over
WebSocket, atproto-style header/payload envelope, whole-object payloads
(`#object`) plus `#identity` / `#account` / `#sync` / `#info` side events,
monotonic per-relay seq cursors with a 7-day default backfill window, and
`ConsumerTooSlow` disconnect as the backpressure mechanism. The contract is
transport-agnostic: an HTTP/2 NDJSON variant and an optional CBOR encoding
are additive P4 options, not P1 work. Rationale: TypeScript-first
(docs.adr.0003); JSON matches the open JCS canonicalization arm; even the
atproto ecosystem ships a JSON facade — "Jetstream is a streaming service
that consumes an ATProto com.atproto.sync.subscribeRepos stream and converts
it into lightweight, friendly JSON"
([jetstream-legacy README](https://raw.githubusercontent.com/bluesky-social/jetstream-legacy/main/README.md),
as of 2026-10-16).

**R2 — Relay economics (TRACKED; funding formula due at the P2 gate).**
Working decision: relays are operated by a member co-op; operating cost is
covered by dues scaled to each instance's consumed firehose volume (events +
bytes), with per-instance publish quotas as the backstop against
free-riding; public funds/grants may seed but not sustain. Dominance
detection (metric proposal, effective P4 when plural relays exist): per
relay r per calendar month, `S(r)` = distinct consumer hosts (PDS/app-view)
with ≥ 1 active firehose connection to r ÷ all distinct consumer hosts
across relays; `P(r)` = Chorus SignedObjects first emitted by r ÷ all
objects emitted (dedup by object id, first-emission attribution);
`HHI = Σ S(r)²`. Alert when any relay exceeds 50% of S or P for 2
consecutive months, or HHI > 0.5. Data source: monthly signed `RelayStats`
attestations (new SignedObject type — needs ProtoLead sign-off)
cross-checked by independent observers, since self-reporting is gameable.
Dominance triggers governance review, not shutdown — opt-in aggregation is
legitimate.

**R3 — Interest-set computation (decided).** For local user u:
`I(u) = F(u) ∪ T_in(u) ∪ T_out(u) ∪ S(u)`, where F = followed author DIDs;
T_in = authors of objects mentioning/targeting u; T_out = authors of objects
targeting u's objects (replies, RightOfReply); S = subscribed topic
predicates. Instance set = union over local users, updated incrementally
from Follow CRDT merges and new local objects; entries expire after 30 days
idle. Fetch tiers: (1) must-fetch — follows, replies, mentions; (2)
topic-fetch — top-k per topic per day (k = 25 default); (3) lazy-fetch —
everything else, by object id over HTTP on demand. `#account` / `#identity`
events always process. P1 filters client-side so the relay never sees the
full interest set; server-side predicates (Jetstream-style `wantedDids` /
`wantedCollections`) are an opt-in P4 optimization with the privacy
trade-off explicit.

**R4 — Delivery SLOs (decided; sanity-checked).** The relay plane keeps
p95 < 5s, defined as two measurable lags: `L1 = t_emit − t_publish`
(publish→firehose emission) and `L2 = t_ingest − t_emit`
(emission→interest-matched subscriber ingest), both p95 < 5s in steady
state, where t_publish is the author-signed object timestamp and
t_emit/t_ingest are relay/subscriber wall clocks. The ActivityPub leg is
separate: p95 < 60s steady state, with explicit degradation allowed under
load spikes. Precedent: during the Nov 2022 exodus a Mastodon instance
showed "multi-hour delays in incoming federation" and a Sidekiq queue
"latent time of about 14 hours"
([nora.codes, "Scaling Mastodon in the Face of an Exodus", 2022-11-10](https://nora.codes/post/scaling-mastodon-in-the-face-of-an-exodus/)).
Measurement: OpenTelemetry traces on publish/emit/ingest, per-relay lag
histograms and cursor-gap metrics exported publicly, SLO burn-rate alerts
(skill.obs.opentelemetry). Author-clock skew is flagged as outliers, not
blamed on the relay.

**R5 — ActivityPub interop (confirmed, refined).** Keep the dual-publish:
`Note` + `Video` attachment for Mastodon rendering (per docs.adr.0002:
Mastodon renders media only on Note objects) and a `Video` activity for
PeerTube-compatible consumers. PeerTube is reference-only (AGPL — no
vendoring or derivation, per skills/registry.yaml `skill.reference.peertube`):
interop by observing its public behavior, never by copying code. Both AP
activities are projections of one underlying SignedObject (same content
hash); idempotency by object id prevents double ingestion. Signatures:
**RFC 9421 HTTP Message Signatures** for new deployments, with legacy
draft-cavage HTTP Signatures retained for Mastodon interop; a mandatory
`Digest` header on every inbox POST. Conformance checklist (normative for
the P1 service): (1) inbox dedup by object id, (2) actor documents
generated from DID documents and signed, (3) Note/Video projection rules
per this section, (4) SSRF protection on all outbox/inbox fetches, (5)
signature-normalization-spoofing defense (verify over the exact bytes
received). Hardening per `skill.activitypub.spec` §B security
considerations.

**R6 — Relay peering (DEFERRED to P4, per ADR-0009 amendments).** Until
P4, the design assumes a single relay; the plurality metrics of R2 remain
active so dominance is detected before peering is ever needed. Peering
semantics are specified in T-fed-002.

## Open questions

1. Relay funding formula (co-op dues vs. quotas vs. hybrid) — tracked in R2;
   decide at the P2 gate with P1 relay cost data.
2. Backfill retention tuning (7-day default; revisit against storage cost
   and reconnect patterns).
3. Publish admission control at relays — rate limits, spam economics, and
   takedown propagation order.
4. Cross-instance reply availability when the author's instance is down
   (shared with docs.spec.protocol §6.5), and whether the P1 relay bridges
   to existing ActivityPub relay infrastructure.
