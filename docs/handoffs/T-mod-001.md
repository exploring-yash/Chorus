---
task_id: T-mod-001
from_agent: JuryEng
to_agents: [ModLead, TrustEng, AmpEng]
status: done
what_changed: "moderation.md v0.2.0 — full jury spec: pool eligibility, cross-community entropy weighting (w ∈ [1,3]), alias-method draw with drand-seeded replayability, majority guard, public per-juror ballots with hash-commit/reveal, M-of-N verdict signature, dry-run simulation with pass criteria, appeal jury (12+3, disjoint), and the amplification linkage (deamplification appeals restore AmplifyDecision within 24h)."
interfaces_touched: [docs.spec.services.moderation]
open_questions:
  - "TS weighted-sampling library: in-repo alias-method port vs audited library (none vetted yet)"
  - "Sybil resistance of threshold + entropy weighting under adversarial farming"
  - "Anonymous-jury (ZK) mode for high-risk cases — P3+"
next_steps:
  - "ModLead: accept spec or raise objections before P2 implementation"
  - "TrustEng: note the safety-floor carve-out (juries never override the illegal-content floor)"
  - "AmpEng: wire 'jury overturn → restore AmplifyDecision within 24h' into the amplification spec"
verification:
  verifier: Verifier
  result: PASS
  notes: "Spec is internally consistent and consistent with intent.md (transparent signed logs; deamplify not erase). Majority guard makes single-community capture impossible by construction; membership proof is replayable. Citations present for external precedents. Remaining risk is sybil resistance, tracked as open question 2."
---
