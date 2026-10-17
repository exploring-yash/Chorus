---
task_id: T-proto-001
from_agent: ProtoLead
to_agents: [SecEng, GraphEng, FedLead]
status: done
what_changed: "ADR-0007 (proposed): SignedObject ids use JCS (RFC 8785) — SHA-256 of canonical JSON, integers only, duplicate keys rejected pre-parse, no Unicode normalization. TS: canonicalize ^5.1.0 + @noble/hashes; signing over JCS({author, prev, timestamp, content}). DAG-CBOR rejected for ids (kept as Option B firehose transport candidate)."
interfaces_touched: [docs.adr.0007]
open_questions:
  - "Include `type` in the signature envelope (recommended) before first test vectors freeze"
  - "Rust JCS implementation for the hot path — none vetted yet"
  - "id encoding: lowercase hex today; multibase CIDv1 reconsideration before Option B firehose"
next_steps:
  - "ProtoLead: author first test vectors (T-proto-002, now unblocked) encoding the JCS rules"
  - "Conductor: Node runtime floor bumped 20 → 22 (.nvmrc + package.json) per the canonicalize ^5 requirement"
  - "SecEng: T-17 (canonicalization) format decision closed by this ADR; remaining work is ingest enforcement + vectors"
verification:
  verifier: Verifier
  result: PASS
  notes: "All npm version claims carry registry citations (canonicalize 5.1.0, @ipld/dag-cbor 10.0.2, cborg 6.1.3, @noble/hashes 2.4.0). ATProto DRISL-CBOR and Mastodon FEP-8b32/eddsa-jcs-2022 interop claims cited. The integers-only narrowing is a Chorus extension that closes the hardest portability gap in RFC 8785."
---
