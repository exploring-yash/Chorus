# Architecture Decision Records

An ADR is a short, dated, signed record of an irreversible decision: what we
chose, why, what we rejected, and what it costs. Format per
docs/agents/README.md (frontmatter + context/decision/consequences/rejected
alternatives). Anyone may propose an ADR; acceptance follows GOVERNANCE.md §3
(lazy consensus: 72h comment period, no unresolved objection).

| # | Title | Status |
| --- | --- | --- |
| [ADR-0001](ADR-0001-speech-hosting-amplification-separation.md) | Speech, hosting, and amplification are separate layers | accepted |
| [ADR-0002](ADR-0002-option-a-then-b-migration.md) | Two-stage strategy: Option A (ActivityPub) then Option B (protocol-native) | accepted |
| [ADR-0003](ADR-0003-typescript-first-stack.md) | TypeScript-first monorepo, Rust for hot paths later | accepted |
| [ADR-0004](ADR-0004-licensing-apache-ccby-dco.md) | Apache-2.0 code + CC-BY-4.0 docs + DCO, no CLA | accepted |
| [ADR-0005](ADR-0005-project-naming-chorus.md) | Project name: Chorus | accepted |
| [ADR-0006](ADR-0006-repository-operations-github-trunk-ci.md) | GitHub, trunk-based dev, signed commits, full CI gates | accepted |
| [ADR-0007](ADR-0007-canonicalization.md) | SignedObject canonicalization: JCS (RFC 8785) | proposed |
| [ADR-0008](ADR-0008-policy-dsl.md) | Amplification policy DSL: Cedar + TS evidence layer | proposed |
| [ADR-0009](ADR-0009-firehose-framing.md) | Firehose framing: JSON text frames over WebSocket | proposed |
