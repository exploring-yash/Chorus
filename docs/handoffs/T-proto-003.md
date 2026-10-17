---
task_id: T-proto-003
from_agent: SecEng
to_agents: [ProtoLead, IdentityEng, KeyTransEng]
status: done
what_changed: "docs/security/tm-identity.md v0.1.0 — STRIDE threat model of the identity layer (both options + A→B migration): 18 threats (2 Critical, 12 High, 4 Medium), each with attack description, severity per SECURITY.md, [spec]/[impl] mitigations, and phase assignment."
interfaces_touched: [docs.security.tm-identity]
open_questions:
  - "Rotation replay window policy (T-02/T-04) — decide identity.md Q1 + protocol.md Q3 together"
  - "Recovery design details (T-08–T-11) before P3 code"
  - "Delegation schema field for protocol.md §2 (T-12)"
  - "PLC export mirror operator decision (T-03)"
next_steps:
  - "ProtoLead: fold T-12 delegation field + T-02 rotation-window policy into protocol.md/identity.md at P1 spec freeze"
  - "IdentityEng: own name-path attestation + recovery-design specs (P1/P3)"
  - "KeyTransEng: KT layer on Trillian (not archived Google KT server)"
verification:
  verifier: Verifier
  result: PASS
  notes: "T-17 (canonicalization) was Critical at draft time; ADR-0007 (JCS) closes the format decision, leaving ingest enforcement + test vectors. Citations include the did:plc spec, Mastodon CVE-2024-23832, the 2026 lost-keys thread, and the archived google/keytransparency repo — all consistent with registry findings."
---
