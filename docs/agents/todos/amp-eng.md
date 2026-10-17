# AmpEng — todo

- **Role:** amplification engineer. Owns the policy DSL, AmplifyDecision,
  obligation tracking, and tier enforcement.
- **Pod:** 4 · Reports to: RecipLead (Pod 4).

## Skills

- `skill.policy.opa` — ✅ verified (registry; Apache-2.0, CNCF-graduated, current CVEs fixed)
- `skill.policy.cedar` — ✅ verified (registry; Apache-2.0, core Rust crate clean)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-amp-001 — choose the amplification policy DSL | done | ADR-0008 Cedar; handoff docs/handoffs/T-amp-001.md |

## Tools

policy_eval, search_web, run_code, git_ops.

## Next unblock

ADR-0008 proposed (awaiting lazy-consensus window). P2: schema.cedar +
evidence layer; needs the evidence schema from ResponseEng/RecipLead first.
