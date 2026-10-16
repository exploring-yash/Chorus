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
| T-skill-001 — vet all 20 registry entries | in_progress | 4 research subagents running; merge + citation check pending |

## Tools

search_web, fetch_url, license_audit, verify_claim, cite_source, git_ops.

## Cadence

Weekly skill refresh; pushes updates to all agents.

## Next unblock

Subagent reports land → corroborate citations → flip entries to
`verified`/`rejected` → present registry to USER for sign-off (kickoff Q2).
