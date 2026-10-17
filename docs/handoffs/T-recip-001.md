---
task_id: T-recip-001
from_agent: RecipLead
to_agents: [ResponseEng, ProtoLead, IdentityEng, ModLead]
status: done
what_changed: "response.md v0.2.0 — right-of-reply eligibility made operational: mention=DID as presumptive subject (auto-eligible, signature = proof of control), name path via attestation (moderation-confirmed), prominence rules (pinned, equal, conformance-tested, graceful AP degradation), abuse resistance (slot caps, relevance rule, structurally no reply-of-reply loops), L0/L1/L2 dispute ladder ending in sortition jury, 90-day lifecycle with manifest-versioning anti-gaming, and the signed responseEligibility snapshot feeding AmplifyDecision obligations."
interfaces_touched: [docs.spec.services.response]
open_questions:
  - "Name-path attestation service unspecified (identity.md dependency — new task T-identity-001)"
  - "Claim rate-limit parameters need abuse modeling"
  - "Jury capacity for contest cases"
next_steps:
  - "ProtoLead: add ClaimContest object to protocol.md §3 (T-proto-004)"
  - "IdentityEng: spec the name-path attestation capability (T-identity-001)"
  - "ResponseEng: implement the claim/pin/contest object flow in P1"
verification:
  verifier: Verifier
  result: PASS
  notes: "Design is consistent with intent.md's reciprocity contract and with moderation.md v0.2.0 (jury L2, deamplify-not-erase). Precedents cited (LCEN, Hamburg §11, BBC, SPJ, DSA art.21, Oversight Board, Community Notes limits, YouTube pins) are design references explicitly marked as non-binding. Tuning numbers flagged as draft defaults."
---
