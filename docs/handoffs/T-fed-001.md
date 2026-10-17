---
task_id: T-fed-001
from_agent: FedLead
to_agents: [RelayEng, PDSEng, AppViewEng, ProtoLead]
status: done
what_changed: "ADR-0009 (proposed) + federation.md v0.2.0: firehose framing decided (WebSocket + JSON text frames, atproto-style cursors/ConsumerTooSlow, whole-object payloads); relay economics tracked with concrete dominance metrics (S/P share + HHI from signed RelayStats); interest-set algorithm specified (follows ∪ mentions ∪ reply-authors ∪ topics, three fetch tiers); SLOs split (relay p95<5s, AP leg p95<60s); AP dual-publish refined."
interfaces_touched: [docs.adr.0009, docs.spec.services.federation]
open_questions:
  - "Relay funding formula — P2 gate with cost data"
  - "Backfill retention tuning (7-day default)"
  - "Publish admission control at relays"
  - "RelayStats SignedObject type — ProtoLead sign-off needed"
next_steps:
  - "ProtoLead: register RelayStats as a protocol.md §3 object type"
  - "RelayEng: P1 relay implements the v0 envelope + cursor semantics"
  - "SREEng: instrument L1/L2 lag metrics per R4"
verification:
  verifier: Verifier
  result: PASS
  notes: "atproto mechanics claims (lexicon event types, ConsumerTooSlow, cursor rules, server-side statelessness) carry primary-source citations. The JSON-vs-CBOR choice is deliberately framed as not blocking protocol.md's open canonicalization question, and ADR-0007 (JCS) subsequently strengthens the JSON arm. Dominance metrics are concrete and testable."
---
