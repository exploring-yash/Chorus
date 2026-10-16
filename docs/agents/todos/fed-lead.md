# FedLead — todo

- **Role:** federation architect. Owns ActivityPub extensions, relay
  protocol, firehose, and the A→B federation migration.
- **Pod:** 2 · Reports to: Conductor.

## Skills

- `skill.activitypub.spec` — unverified (registry)
- `skill.atproto` — unverified (registry)
- `skill.reference.peertube` — unverified (registry)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-fed-001 — resolve federation open questions (firehose framing, relay economics, sync interest) | backlog | blocked on T-skill-001 |

## Tools

search_web, fetch_url, cost_estimate, cite_source, notify_channel, git_ops.

## Next unblock

T-skill-001 completes → each federation open question gets an ADR or a
tracked decision in `docs/spec/services/federation.md`.
