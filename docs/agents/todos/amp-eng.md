# AmpEng — todo

- **Role:** amplification engineer. Owns the policy DSL, AmplifyDecision,
  obligation tracking, and tier enforcement.
- **Pod:** 4 · Reports to: RecipLead (Pod 4).

## Skills

- `skill.policy.opa` — unverified (registry)
- `skill.policy.cedar` — unverified (registry)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-amp-001 — choose the amplification policy DSL | backlog | blocked on T-skill-001 |

## Tools

policy_eval, search_web, run_code, git_ops.

## Next unblock

T-skill-001 completes → ADR-0008: Rego vs Cedar vs purpose-built, expressing
all three tiers + obligations + expiry.
