---
id: docs.adr.0007
title: "SignedObject canonicalization"
class: adr
owner_agent: ProtoLead
authoring_agents: [ProtoLead]
reviewing_agents: [Verifier]
human_signoff: null
version: 1.1.0
status: accepted
created_at: 2026-10-16T00:00:00Z
updated_at: 2026-12-09T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.protocol, docs.adr.0003]
citations:
  - url: https://www.rfc-editor.org/rfc/rfc8785
    quote: "This specification defines how to create a canonical representation of JSON data by building on the strict serialization methods for JSON primitives defined by ECMAScript, constraining JSON data to the Internet JSON (I-JSON) subset, and by using deterministic property sorting."
  - url: https://www.rfc-editor.org/rfc/rfc8785
    quote: "JSON objects MUST NOT exhibit duplicate property names."
  - url: https://registry.npmjs.org/canonicalize
    quote: "JSON canonicalize function. Creates crypto safe predictable canonicalization of JSON as defined by RFC8785. TypeScript type definitions are included."
  - url: https://registry.npmjs.org/canonicalize
    quote: "Duplicate property names are resolved here, last-one-wins, by JSON.parse — before canonicalize() ever sees the data. To reject documents that carried duplicates on the wire, inspect untrustedInputText before this line."
  - url: https://ipld.io/specs/codecs/dag-cbor/spec/
    quote: "Use the 'Deterministically Encoded CBOR' rule suggestions defined in section 4.2 of RFC 8949 … The keys in every map must be sorted in (byte-wise) lexical order, including their major type 3 and length. Therefore, the keys are sorted by length first."
  - url: https://ipld.io/specs/codecs/dag-cbor/spec/
    quote: "JavaScript users are encouraged to use @ipld/dag-cbor for DAG-CBOR encoding and decoding."
  - url: https://atproto.com/specs/repository
    quote: "The process for signing a commit is to populate all the data fields, and then serialize the unsigned commit with DRISL CBOR. The output bytes are then hashed with SHA-256, and the binary hash output (without hex encoding) is then signed."
  - url: https://raw.githubusercontent.com/mastodon/documentation/main/content/en/spec/security.md
    quote: "it uses JSON Canonicalization Scheme instead of RDF Dataset Canonicalization, which is much simpler and less resource-intensive"
  - url: https://registry.npmjs.org/cborg
    quote: "Fast CBOR with a focus on strictness"
signature: unsigned (pending key setup)
---

# ADR-0007: SignedObject canonicalization

## Context

protocol.md §2 pins the invariant: `id` equals the hash of canonicalized
`content`. Its §6 open question 1 leaves the canonicalization format
undecided, and protocol/test-vectors/README.md makes this ADR the gate:
"the first vector decides it, so it needs an ADR." Because `id` is
content-addressed and `prev` chains objects by id, any change to the
canonical form invalidates every id, signature chain, and relay cache
forever. The format must be frozen before the first test vector ships and
must produce byte-identical output in every implementation, indefinitely.

Three constraints dominate:

- **TypeScript-first (ADR-0003):** the canonicalizer needs a mature,
  maintained TS implementation today; Rust arrives later for hot paths.
- **Option A then Option B (ADR-0002):** objects first travel in ActivityPub
  JSON envelopes; protocol.md promises "the envelope can change without
  migrating data," so ids must be computable from the JSON content itself,
  not from a transport encoding.
- **Crypto hygiene:** hash only canonical bytes; Ed25519 over a canonicalized
  message (protocol.md §2; skills/registry.yaml pins `@noble/ed25519`
  >= 3.2.0).

Candidates: JCS (RFC 8785) — deterministic sorted-key JSON — versus
deterministic CBOR (RFC 8949 §4.2, DAG-CBOR profile).

## Decision

**Chorus computes SignedObject ids with JCS: `id = lowercase-hex(
SHA-256( UTF-8( JCS(content) ) ) )`.**

### The canonicalization algorithm (normative)

1. **Content restrictions** — `content` MUST be I-JSON (RFC 8785 §3.1),
   narrowed by Chorus; objects violating them are rejected:
   - **No duplicate property names.** ECMAScript `JSON.parse` silently
     resolves duplicates last-one-wins before canonicalization sees the data,
     so receivers MUST detect duplicates on the raw text and reject the
     object *pre-parse*.
   - **No floats.** Numbers MUST be integers. RFC 8785 permits IEEE-754
     doubles and requires shortest-round-trip (Ryu-style) serialization —
     the hardest rule for non-JS implementations; Chorus narrows it to
     integers so a Rust/Go port cannot diverge on float formatting
     *(reasoning)*. Fractional values MUST be strings (RFC 8785 itself
     recommends strings for precision-sensitive numbers). NaN and ±Infinity
     are rejected (RFC 8785 §3.2.2.3).
   - **No Unicode normalization.** Strings are preserved "as is" (RFC 8785
     §3.1); lone surrogates cause an error (RFC 8785 §3.2.2.2). Normalizing
     on one hop and not another would fork ids.
2. **Canonical form:** JCS per RFC 8785 — object properties sorted
   recursively by code point of the *unescaped* name; array element order
   preserved; no whitespace; ECMAScript string/number serialization
   (lowercase `\u` escapes; shortest-form integers).
3. **Digest:** SHA-256 over the UTF-8 bytes of the canonical form; `id` is
   the 64-character lowercase hex string (encoding is revisitable — see Open
   items).
4. **Signing (same canonicalizer, same rules):** `signature` is Ed25519 over
   the SHA-256 digest of `JCS({type, author, prev, timestamp, content})` — the
   envelope named by protocol.md §2's comment; the signature string is
   base64url-encoded *(reasoning: multibase/JWS convention)*. `type` was
   added to the signed envelope on acceptance (2026-12-09, open item 1
   resolution): without it, a `Response` signature replays as a `Follow`.

### Libraries (all versions verified against the npm registry on 2026-10-16)

- **TypeScript/Node (primary, ADR-0003):** `canonicalize` ^5.1.0 — Apache-2.0,
  maintained by Samuel Erdtman, an RFC 8785 co-author; bundled TS types;
  SLSA-provenance npm releases; engines `node >= 22`. **This raises the
  runtime floor from Node 20 to Node 22** (ADR-0003 amendment); the floor is
  consistent with the WebTorrent skill's Node ≥22 requirement
  (skills/registry.yaml).
- **Hashing:** `@noble/hashes` ^2.4.0 (MIT, `sha256`).
- **Other languages:** RFC 8785 Appendix G lists multiple open-source
  implementations; none vetted for Chorus yet — see Open items.

## Consequences

- **Ids verify against the bytes actually on the wire.** In Option A, the
  JSON object inside the ActivityPub envelope *is* the input to
  canonicalization — no second encoding, no encode/decode divergence class.
- **Test vectors become trivial to author.** Expected `id` = `sha256sum` of
  the canonical JSON file; RFC 8785 ships published test vectors and a
  conformance comparison exists; this fits the
  protocol/test-vectors/README.md "good-first-issue" ergonomics.
- **Fediverse alignment.** The ActivityPub ecosystem's object-integrity
  direction (FEP-8b32, `eddsa-jcs-2022`, verification landing in unreleased
  Mastodon 4.7 as of 2026-10-16) uses the same canonicalization — Chorus
  objects can carry interoperable proofs.
- **Verification cost.** Relays must canonicalize (one stringify pass) before
  verifying `id`/signature; acceptable for P1–P2, and the Rust hot path
  (ADR-0003) gets its own JCS implementation (open item).
- **Spec status.** RFC 8785 is Informational, not standards-track; Chorus
  freezes behavior via pinned dependency versions plus CI-run test vectors,
  not by spec status alone.

## Rejected alternatives

- **Deterministic CBOR / DAG-CBOR** — compact and production-proven: ATProto
  content-addresses its records with dag-cbor and signs the SHA-256 of the
  canonical CBOR serialization of the unsigned commit (its spec now calls
  the codec "DRISL CBOR"); TS libraries are mature (`@ipld/dag-cbor` 10.0.2,
  `cborg` 6.1.3). Rejected because: (1) Option A's wire format is JSON, so
  CBOR ids would force every content object to exist in two encodings with a
  conversion step that must stay bug-for-bug stable forever — precisely the
  divergence ids must avoid *(reasoning)*; (2) opaque binary bytes kill the
  test-vector/debug ergonomics; (3) JavaScript's int/float model adds
  footguns (encoders use a `Number.isInteger` heuristic to choose integer vs
  float64; float64 is mandatory for floats; `-0.0` is normalized). CBOR
  remains a candidate for Option B firehose *transport/framing* — a wire
  change that does not touch ids *(reasoning)*.
- **RDF dataset canonicalization (URDNA2015 / LD signatures)** — complex and
  resource-intensive; the fediverse itself moved to JCS for object proofs
  (Mastodon security doc citation above).
- **Key-sorted `JSON.stringify` libraries** (e.g. `json-stringify-deterministic`
  1.0.18, MIT) — deterministic key sorting, but not RFC 8785-conformant
  ("deterministic version of JSON.stringify() so you can get a consistent
  hash"); no cross-language conformance vectors. Unsuitable for cryptographic
  ids.

## Open items

1. ~~Signature envelope completeness — `type` unsigned~~ **Resolved
   (2026-12-09):** `type` is now in the signed envelope; protocol.md §2
   updated (task T-proto-006). Prevents type-swap replay.
2. **Non-TS implementations** — the Rust hot path (ADR-0003) needs a JCS
   implementation validated against the RFC 8785 vectors; none vetted as of
   2026-12-09 (tracked in T-skill-002).
3. **`id` string encoding** — lowercase hex today; reconsider multibase CIDv1
   (sha2-256 multihash) alignment with the delivery-layer CAS (protocol.md
   §5) before the Option B firehose lands.
