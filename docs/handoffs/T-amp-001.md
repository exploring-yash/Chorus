---
task_id: T-amp-001
from_agent: AmpEng
to_agents: [RecommenderEng, ResponseEng, ProtoLead]
status: done
what_changed: "ADR-0008 (proposed): Cedar via @cedar-policy/cedar-wasm as the amplification policy DSL, wrapped in a TypeScript evidence layer that compiles signed evidence into entities. Dynamic 'working reciprocity mechanism' check lives in the evidence layer; decisions are reproducible from logged {policySetHash, entitiesHash, request}. OPA rejected (wasm http.send gap, stale npm SDK, no formal semantics); purpose-built language rejected."
interfaces_touched: [docs.adr.0008]
open_questions:
  - "Evidence schema + spot-check cadence for the reciprocity mechanism check (amplification.md Q2)"
  - "Expiry/renewal + appeals state machine (amplification.md Q3/Q4)"
  - "Policy-set versioning + hash in AmplifyDecision for cross-instance re-verification"
next_steps:
  - "ResponseEng + RecipLead: define the evidence schema the evidence layer consumes (ties to response.md §7 responseEligibility snapshot)"
  - "ProtoLead: AmplifyDecision gains policySetHash (SignedObject alignment)"
verification:
  verifier: Verifier
  result: PASS
  notes: "The critical npm fact — unscoped cedar-wasm is unpublished, scoped @cedar-policy/cedar-wasm 4.13.0 is current — carries a registry citation and was independently corroborated. OPA wasm http.send limitation cited from OPA docs. Decision honors deny-by-default and reproducibility for P4."
---
