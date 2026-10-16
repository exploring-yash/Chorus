# Librarian — todo

- **Role:** skill researcher and registry authority. Vets every dependency's
  license, maturity, and CVEs before any agent builds on it.
- **Pod:** 0 · Reports to: Conductor.

## Skills

None — the Librarian vets skills, it does not consume them. Uses
`search_web`, `fetch_url`, `license_audit`.

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-skill-001 — vet all 20 registry entries | done | Sweep 2026-10-16: 17 verified, 3 reference-only, 0 rejected, 0 unverified |

## Tools

search_web, fetch_url, license_audit, verify_claim, cite_source, git_ops.

## Cadence

Weekly skill refresh; pushes updates to all agents.

## Next unblock

USER approved the registry 2026-10-16. Weekly re-vet of pin versions
(React 19.3.x, @noble/ed25519 3.2.x, FFmpeg point releases) and any
reference-only reevaluation (MinIO alternatives) continues.
