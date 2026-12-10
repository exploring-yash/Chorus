---
id: docs.status
title: "Chorus Public Status Dashboard"
class: status
owner_agent: Conductor
authoring_agents: [Conductor]
reviewing_agents: []
human_signoff: null
version: 0.1.0
status: accepted
created_at: 2025-01-01T00:00:00Z
updated_at: 2026-12-09T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.adr.0006]
citations: []
signature: unsigned (pending key setup)
---

# Chorus Status Dashboard

Generated snapshot. Live repository: https://github.com/exploring-yash/Chorus.
Auto-generated metrics (merge latency, review depth, escalation rate) will be
wired to the CI pipeline in P1.

## Phase

<!-- BEGIN plan-generated -->

| Phase | done/total | active | blocked | queue head |
| --- | --- | --- | --- | --- |
| P0 | 17/27 | 1 | 1 | T-proto-007, T-proto-002, T-proto-004 |
| P1 | 0/3 | 0 | 0 | — |
| P2 | 0/1 | 0 | 0 | — |
| P4 | 0/2 | 0 | 0 | — |

| Metric | Value |
| --- | --- |
| total tasks | 33 |
| done | 17 |
| blocked | 1 |
| escalation rate | 0% |
| tasks missing four_point.pro_gap | 0 |
| queue length | 5 |

<!-- END plan-generated -->

## Repository health

| Metric | Target | Current |
| --- | --- | --- |
| Time-to-merge (p50) | ≤ 24h | n/a (not published) |
| Time-to-merge (p95) | ≤ 72h | n/a |
| Signed-commit rate | 100% | n/a |
| Docs-freshness | 100% | n/a |
| Escalation rate | ≤ 10% of tasks | n/a |
| Verifier FAIL rate | ≤ 15% | n/a |

## Open help-wanted (P0)

See issues labeled `good first issue` (label created by `tools/gh-labels.sh`;
issue drafts in `docs/issues/`): docs review, skill vetting, spec review,
test vectors, CI hardening.
