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
| T-proto-001 — SignedObject canonicalization ADR | done | ADR-0007 JCS; handoff docs/handoffs/T-proto-001.md |
| T-proto-002 — first protocol test vector | ready | unblocked by T-proto-001; encode the JCS rules |

## Tools

search_web, run_code, sign_artifact, cite_source, notify_channel, git_ops.

## Next unblock

ADR-0007 proposed (awaiting lazy-consensus window). Author the first test
vector (T-proto-002) with the JCS rules: re-ordering, duplicate keys, floats,
non-UTF-8 negatives.
