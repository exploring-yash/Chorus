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
| T-amp-001 — choose the amplification policy DSL | ready | unblocked by sweep 2026-10-16 |

## Tools

policy_eval, search_web, run_code, git_ops.

## Next unblock

Skills verified. ADR-0008: Rego vs Cedar vs purpose-built, expressing all
three tiers + obligations + expiry.
