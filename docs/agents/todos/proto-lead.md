# ProtoLead — todo

- **Role:** protocol architect. Owns DID methods, SignedObject schema, wire
  format, and the protocol ADRs.
- **Pod:** 1 · Reports to: Conductor.

## Skills

- `skill.did.w3c` — ✅ verified (registry; W3C-20150513)
- `skill.crypto.ed25519` — ✅ verified (registry; pin @noble/ed25519 ≥3.2.0)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-proto-001 — SignedObject canonicalization ADR | ready | unblocked by sweep 2026-10-16 |
| T-proto-002 — first protocol test vector | backlog | depends on T-proto-001 |

## Tools

search_web, run_code, sign_artifact, cite_source, notify_channel, git_ops.

## Next unblock

Skills verified. Start the canonicalization evaluation (JCS vs CBOR) →
ADR-0007.
