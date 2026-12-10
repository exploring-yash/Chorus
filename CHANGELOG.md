# Changelog

All notable changes to this project are documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Chorus uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html) for the
protocol and services, and calendar versioning (`YYYY.MM`) for clients.

## [Unreleased]

### Added (P0 — repository foundation)

- Repository scaffold: README, CONTRIBUTING, GOVERNANCE, SECURITY, CODE_OF_CONDUCT, MAINTAINERS, CHANGELOG.
- Licenses: Apache-2.0 (code), CC-BY-4.0 (docs), DCO 1.1 (no CLA).
- Architecture Decision Records ADR-0001 … ADR-0006.
- Design intent, system overview, protocol skeleton, and service spec stubs under `docs/spec/`.
- Agent orchestration build system under `docs/agents/`, including the full starter prompt.
- Skills registry seed (`skills/registry.yaml`) awaiting verification.
- CI gate set: commitlint, markdownlint, yamllint, gitleaks, DCO check, license check, docs-frontmatter check, link check.
- Issue templates (bug, feature, spec change) and PR template.
- Placeholders for `protocol/`, `services/`, `clients/`, `infra/`, `agents/`.
- FUNDING.md (neutral funding posture) and the agent readiness board.
- Per-agent todo files (`docs/agents/todos/`) and key-provisioning procedure.
- Kickoff bundle: repo-setup checklist, P0 todo ledger seed, `tools/gh-labels.sh`, five good-first-issue drafts.

### Added (P0 — Librarian sweep, USER-approved 2026-10-16)

- `skills/registry.yaml` vetted: 17 verified, 3 reference-only (PeerTube AGPL, MinIO AGPL + archived, PhotoDNA proprietary), 0 rejected, with citations and consumption rules (FFmpeg separate-process, @noble/ed25519 ≥3.2.0, React ≥19.3.1, WebTorrent ≥3.0.x, OTel JS SDK ≥2.8.0, sortition pinned to rand WeightedIndex).

### Changed (P0 — delta re-vet, 2026-12-09)

- `skills/registry.yaml` re-vetted after 53 days: version bumps (FFmpeg 9.1, SVT-AV1 4.3.0, OPA 1.23.2, Cedar 4.15.0, rand 0.10.5, OTel JS 2.12.1, @noble/ed25519 3.3.0, Trillian 1.8.1); **WebTorrent flipped verified → re-vet** (CVE-2026-124582, public exploit, unfixed); MinIO/PeerTube caveats strengthened; source-URL fixes (react/react, meta/ThreatExchange, w3.org/TR/did/); quarterly `review_by` dates added; `tools/check-registry.mjs` schema gate.

### Added (P0 — spec wave 1, 2026-10-16)

- ADR-0007 (proposed): SignedObject canonicalization = JCS (RFC 8785); Node floor 20 → 22.
- ADR-0008 (proposed): amplification policy DSL = Cedar via @cedar-policy/cedar-wasm + TS evidence layer.
- ADR-0009 (proposed): firehose framing = JSON text frames over WebSocket.
- `docs/security/tm-identity.md`: STRIDE threat model, 18 threats (2 Critical, 12 High).
- `docs/costs.md`: video pipeline cost model — egress 85% / storage 13% / transcode 2%; lazy-dominant hybrid policy.
- Spec updates: `federation.md` v0.2.0 (R1–R5 resolved), `moderation.md` v0.2.0 (jury design + dry-run), `response.md` v0.2.0 (right-of-reply eligibility), `video-pipeline.md` v0.2.0.
- Handoff notes for all seven wave tasks under `docs/handoffs/`.

### Security

- Nothing to report yet. See [SECURITY.md](SECURITY.md) for how to report.

### Fixed (P0 — CI repair, 2026-12-09)

- `hashFiles()` at job level had silently broken the workflow since 2026-10-16 (zero jobs on every push); moved to step level and added an actionlint job.
- commitlint: config was invalid JS; scope/type enums widened; the wagoid docker action replaced with our own commitlint over the event range.
- yamllint: `extends: default` removed (dropped upstream); line-length disabled for prose YAML.
- Five broken relative links fixed; SPJ citation URL corrected; bot-blocked primary sources documented in `.lycheeignore`.
- All 15 CI jobs green on remote main.

## [0.1.0] — unreleased placeholder

No tagged release yet. The first tag ships with P1.
