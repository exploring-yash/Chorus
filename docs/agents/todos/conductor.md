# Conductor — todo

- **Role:** top-level orchestrator. Owns the agent graph, task assignment,
  and the escalation gate. Never lets a decision blur the
  speech/hosting/amplification separation.
- **Pod:** 0 · Reports to: USER.

## Skills

None (uses all base tools; grants specialized tools per §8).

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-repo-001 — repo scaffold | done | commit `48f265b` |
| T-repo-002 — live-repo references | done | commit `032a919` |
| T-repo-003 — ruleset/branch protection | in_progress (human) | `docs/ops/repo-setup-checklist.md` |
| T-repo-004 — labels + good-first-issues | ready (human) | `tools/gh-labels.sh`, `docs/issues/` |
| Orchestrate Librarian sweep | in_progress | subagents running; merge = T-skill-001 |

## Tools

All base tools (§8).

## Cadence

Standup every 25 tasks; phase-gate report; kickoff questions (§12.8) answered
by the user at start.

## Next unblock

Librarian sweep results → registry sign-off presentation to USER.
