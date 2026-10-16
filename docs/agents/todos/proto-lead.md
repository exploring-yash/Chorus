# ProtoLead — todo

- **Role:** protocol architect. Owns DID methods, SignedObject schema, wire
  format, and the protocol ADRs.
- **Pod:** 1 · Reports to: Conductor.

## Skills

- `skill.did.w3c` — unverified (registry)
- `skill.crypto.ed25519` — unverified (registry)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-proto-001 — SignedObject canonicalization ADR | ready | blocked on T-skill-001 |
| T-proto-002 — first protocol test vector | backlog | depends on T-proto-001 |

## Tools

search_web, run_code, sign_artifact, cite_source, notify_channel, git_ops.

## Next unblock

T-skill-001 completes → canonicalization evaluation (JCS vs CBOR) → ADR-0007.
