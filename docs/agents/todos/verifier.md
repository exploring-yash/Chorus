# Verifier — todo

- **Role:** independent QA. Runs the §9 verification loop on every artifact;
  the only agent whose approval is mandatory for every PR. Can address any
  agent directly; none may refuse.
- **Pod:** 0 · Reports to: Conductor (functionally independent).

## Skills

None (audits others' work; sole holder of `adversarial_review`).

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| (no assigned task) | standby | Reviews every PR; co-signs registry flips with citations checked |

## Tools

adversarial_review, verify_claim, cite_source, sign_artifact, git_ops.

## Next unblock

Nothing — joins the Librarian merge review when T-skill-001 lands.
