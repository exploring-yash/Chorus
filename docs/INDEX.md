# Chorus Documentation Index

Master index of all documentation. Every doc in this repository must be
reachable from here (discoverability rule, per docs/agents/README.md).

## Start here

- [README.md](../README.md) — the front door
- [CONTRIBUTING.md](../CONTRIBUTING.md) — how to contribute
- [GOVERNANCE.md](../GOVERNANCE.md) — who decides what, and how
- [SECURITY.md](../SECURITY.md) — report a vulnerability
- [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) — community standards

## Design

- [spec/intent.md](spec/intent.md) — why Chorus exists (the "why")
- [spec/system-overview.md](spec/system-overview.md) — Option A/B architecture summary
- [spec/roadmap.md](spec/roadmap.md) — phases P0–P4
- [spec/protocol.md](spec/protocol.md) — protocol skeleton (signed objects, DIDs, federation)
- [costs.md](costs.md) — video pipeline cost model (pricing snapshot 2026-10-16)
- [spec/services/](spec/services/README.md) — per-service specs

## Decisions

- [adr/](adr/README.md) — Architecture Decision Records (ADR-0001 … ADR-0009)

## Planning

- [plan/MASTER-PLAN.md](plan/MASTER-PLAN.md) — generated master plan (phase gates, decision ledger, task register, graph, burndown)
- [plan/PRIORITY-TODO.md](plan/PRIORITY-TODO.md) — generated priority pull queue (NEXT-n, per-agent pull lists, blocked, review)
- [plan/tasks.yaml](plan/tasks.yaml) — single source of truth; edit only this, then run `node tools/update-plan.mjs`
- [agents/P0-TODO-LEDGER.md](agents/P0-TODO-LEDGER.md) — historical seed ledger (2026-10-16), superseded by `docs/plan/tasks.yaml`

## Operations

- [agents/](agents/README.md) — agent-orchestration build system
- [agents/README.md](agents/README.md) · [agents/READINESS.md](agents/READINESS.md) — who the agents are and whether they're ready
- [agents/P0-TODO-LEDGER.md](agents/P0-TODO-LEDGER.md) — seeded P0 task ledger
- [ops/repo-setup-checklist.md](ops/repo-setup-checklist.md) — rulesets, labels, branch protection
- [issues/](issues/README.md) — good-first-issue drafts ready to post
- [status.md](status.md) — public project dashboard (generated)
- [faq.md](faq.md) — frequently asked questions
- [glossary.md](glossary.md) — shared vocabulary

## Working areas (placeholders until content lands)

- [tutorials/](tutorials/README.md)
- [handoffs/](handoffs/README.md) — agent-to-agent handoff notes
- [migrations/](migrations/README.md) — protocol/schema migration guides
- [postmortems/](postmortems/README.md) — incident postmortems
- [runbooks/](runbooks/README.md) — operational runbooks
- [security/](security/README.md) — threat models

## Reviews (2026-12-09)

- [FOUR-POINT-REVIEW-2026-12-09.md](../reviews/FOUR-POINT-REVIEW-2026-12-09.md) — professional four-lens review of everything implemented, with the top-10 gap register
- [RAW-MATERIALS.md](../reviews/RAW-MATERIALS.md) — primary-source bibliography for every decision (incl. three corrections to existing artifacts)
- [REGISTRY-REVET-2026-12-09.md](../reviews/REGISTRY-REVET-2026-12-09.md) — 53-day skills-registry delta re-vet (8 critical follow-ups)
- [T-mod-001-simulation.md](../reports/T-mod-001-simulation.md) — sortition dry-run results (PASS)
