# FedLead — todo

- **Role:** federation architect. Owns ActivityPub extensions, relay
  protocol, firehose, and the A→B federation migration.
- **Pod:** 2 · Reports to: Conductor.

## Skills

- `skill.activitypub.spec` — ✅ verified (registry; W3C-20150513; implementation-level SSRF/signature risks noted)
- `skill.atproto` — ✅ verified (registry; MIT OR Apache-2.0)
- `skill.reference.peertube` — ⚠️ reference-only (registry; AGPL-3.0, interop-by-observation)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-fed-001 — resolve federation open questions (firehose framing, relay economics, sync interest) | done | ADR-0009 + spec v0.2.0; handoff docs/handoffs/T-fed-001.md |

## Tools

search_web, fetch_url, cost_estimate, cite_source, notify_channel, git_ops.

## Next unblock

ADR-0009 proposed (awaiting lazy-consensus window). P1 relay builds the v0
envelope; funding formula decided at the P2 gate.
