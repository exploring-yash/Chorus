---
id: reviews.four-point-2026-12-09
title: "Four-Point Professional Review of All Implemented Artifacts (2026-12-09)"
class: review
status: done
signature: unsigned (pending key setup)
---

# Four-Point Professional Review — 2026-12-09

Scope: all P0 artifacts (scaffold, governance, CI, skills registry, agent
orchestration, ADRs 0001–0009, protocol skeleton, service specs, identity
threat model, cost model). Method: a dedicated review agent read every
artifact and applied four lenses per area — (1) what a top professional in
the subfield would do that isn't being asked, (2) the rawest material,
(3) specific method/tool improvements, (4) what, other than us, would show
the result right. Status column shows where each top finding landed.

## A. Protocol & identity

| # | Finding | Status |
| --- | --- | --- |
| 1 | `type` was unsigned (ADR-0007 open item 1) — type-swap replay | **fixed** — T-proto-006 (2026-12-09) |
| 2 | Zero test vectors existed; T-proto-002 was backlog | **ready** — T-proto-002 |
| 3 | Delegation schema (tm-identity T-12) unscheduled | **tracked** — T-identity-002 |
| 4 | Rotation-replay window undecided | **tracked** — T-proto-007 |
| 5 | RFC 8032, RFC 7033, FEP-8b32, multihash/CID, W3C DID test suite, did:web fallback never cited | **partially fixed** — RFC 7033 cited (2026-12-09); FEP-8b32 in bibliography |

Raw material: RFC 8032, RFC 7033, FEP-8b32, multihash/CID specs, W3C
did-test-suite, did:web spec, canonicalize test suite + the
json-canonicalisation comparison corpus.

Verifier: cross-implementation conformance (canonicalize vs a future Rust
port), Ed25519 differential tests vs RFC 8032 + libsodium, did:plc ops
validated against live plc.directory exports.

## B. Federation

| # | Finding | Status |
| --- | --- | --- |
| 1 | Relay ↔ relay peering never defined; plurality claim ungrounded | **fixed** — R6 deferral (2026-12-09), T-fed-002 |
| 2 | AP interop prose: "HTTP Signatures" unnamed, no Digest, no conformance checklist | **fixed** — RFC 9421 + legacy draft-cavage + Digest + 5-item checklist (2026-12-09) |
| 3 | No relay-plane sizing model (2 MB frames × fan-out × 7-day backfill) | open — T-fed-002 scope |
| 4 | RelayStats object (R2 dependency) not registered | **ready** — T-proto-005 |

Raw material: ActivityPub errata, RFC 9421, JSON-LD 1.1, Mastodon AP
implementation docs, PeerTube federation architecture docs,
ActivityPub.rocks test suite.

Verifier: dual-publish interop tests against live Mastodon/PeerTube
instances; ActivityPub.rocks conformance; publish `chorus:responseType` as
an actual FEP; publish L1/L2 lag histograms.

## C. Video & delivery

| # | Finding | Status |
| --- | --- | --- |
| 1 | Model omits API request costs (~900 segment objects/video) and origin-fill egress | **fixed** — costs.md §3.1 (2026-12-09), T-video-002 |
| 2 | 2-second segment choice never justified against request fees/first-view latency | **fixed** — §3.1 tradeoff recorded |
| 3 | Spot-interruption rate never estimated ("loses ≤ 2 s" is a hope) | open — T-video-002 |
| 4 | Ladder is bitrate-only (no 480p/720p mobile rung) — undocumented decision | open — T-video-002 |

Raw material: ISO/IEC 23000-19 (CMAF), DASH-IF IOP, Apple HLS authoring
spec, AWS spot-price history API, the S3 request-fee rows in the same
price-list JSONs already cited.

Verifier: real transcode benchmarks on c7g-class hardware before P1
sizing; quarterly re-pricing against the AWS Price List API + R2/B2/Bunny
pages; synthetic-traffic load test of the lazy-hybrid path.

## D. Reciprocity & amplification

| # | Finding | Status |
| --- | --- | --- |
| 1 | Name path (§2.4) depends on an attestation capability "not yet specified" | **fixed** — gate line (2026-12-09), T-identity-001 |
| 2 | Cross-spec drift: amplification.md Q1/Q2 open though decided | **fixed** — closed with pointers (2026-12-09) |
| 3 | Evidence layer unspecified; "reproducible decisions" is prose, not a gate | **fixed** — entities.json fixture requirement tied to ADR-0008 open item 1 |
| 4 | Pin expiry aligned to an AmplifyDecision cadence that never existed | **fixed** — 90-day default defined (2026-12-09) |

Raw material: EU DSA 2022/2065 (EUR-Lex), LCEN art. 6 IV (Légifrance),
Meta Oversight Board charter, Community Notes papers index, cedar-spec.

Verifier: media-law practitioner review; Cedar-community policy review;
the client conformance suite (a client that buries the pin must fail it);
bridging scores benchmarked against public Birdwatch data.

## E. Moderation & governance

| # | Finding | Status |
| --- | --- | --- |
| 1 | T-mod-001 done without its simulation; reports/ empty | **fixed** — simulation executed (T-mod-002, PASS) |
| 2 | Statistics bug: ~40% spurious χ² failure; unsatisfiable 5%-per-user bound | **fixed** — aggregate χ² + z-score bound |
| 3 | Capture criterion "≤50% baseline AND ≤2%" mathematically unsatisfiable (w∈[1,3] floors largest-community share at ~0.33) | **fixed** — re-scoped with derivation |
| 4 | CoC/appeals terminate in the bootstrap maintainer; dashboard dates unwired | open — GOVERNANCE.md §4.4/§8 (user decision) |
| 5 | "Impressions" trigger undefined | **fixed** — deferred-with-metric (2026-12-09) |

Raw material: drand specification, EU Terrorist Content Regulation
2021/784, NCMEC cybertipline docs, Oversight Board charter.

Verifier: seeded reproducible simulation a third party can re-run;
trust-and-safety red-team of the jury design; published verdicts.

## F. Skills registry & Librarian process

| # | Finding | Status |
| --- | --- | --- |
| 1 | No review dates, no scheduled re-vetting | **fixed** — `review_by` per entry + T-skill-003 cadence |
| 2 | Not machine-checkable | **fixed** — tools/check-registry.mjs CI job |
| 3 | Missing load-bearing P1 skills: ws, libsodium, Rust-JCS, HTTP-signatures lib, did:plc resolver | **tracked** — T-skill-002 |
| 4 | `reference-only` status undocumented | **fixed** — skills/README.md |

Raw material: SPDX license list, OSV API, ClearlyDefined, GitHub Advisory
DB, REUSE spec, SLSA provenance spec.

Verifier: OSV + GitHub Advisory queries in CI; OpenSSF Scorecard badge;
SBOM per release; a second, non-Librarian reviewer on the weekly cadence.

## G. Agent orchestration & planning docs

| # | Finding | Status |
| --- | --- | --- |
| 1 | No budget/halting controls; "do not stop until…" is an unbounded loop | open — ORCHESTRATION_PROMPT budgets section (backlog) |
| 2 | Verification self-referential; nothing machine-checks done→reviews artifact | **fixed** — the planning system (W2 + generated todos) + handoff gate |
| 3 | Tool registry matches no real runtime; sign_artifact unimplemented | open — retitle or bind to runtime |
| 4 | Ledger↔todos sync already broken (T-proto-002 disagreement) | **fixed** — single source of truth (tasks.yaml) |
| 5 | No prompt-injection guardrail on the Librarian's web fetches | open — §6 guardrail amendment (backlog) |

Raw material: OWASP Top 10 for LLM Applications, NIST AI RMF, Anthropic
"Building effective agents", did:web as agent-identity raw material.

Verifier: an independent second agent run (different model/seed) diffing
outputs; an OWASP-LLM red-team of the orchestration prompt; a non-bootstrap
human auditing the ledger↔handoffs↔reviews chain.

## H. CI, tools, repo operations

| # | Finding | Status |
| --- | --- | --- |
| 1 | `main` unprotected in reality (ruleset targets nothing, no required checks) | **in progress** — T-repo-003 (human) |
| 2 | commitlint.config.js invalid JS; dependabot scopes rejected | **fixed** — 2026-12-09 |
| 3 | Five promised gates missing (sign, docs-freshness, citation, SBOM, cost) | **partially fixed** — freshness/discoverability/citation/registry/plan gates added; sign+SBOM+cost remain |
| 4 | ADR-0006 promises sign-check; checklist overrides it without an ADR | **fixed** — decision recorded in the checklist; ADR amendment recommended when keys land |
| 5 | Actions tag-pinned, not SHA-pinned; no harden-runner | **fixed** — SHA-pinned 2026-12-09 |
| 6 | check-dco accepts any sign-off (no author match); squash-merge false-fails | **fixed** — email match + --no-merges |
| 7 | check-docs-frontmatter accepts placeholder signatures/statuses | **fixed** — status vocab + id uniqueness + date sanity |

Raw material: GitHub rulesets REST API, OpenSSF Scorecard, OWASP CI/CD
Top 10, GitHub Actions security hardening guide, SLSA.

Verifier: Scorecard score + badge; rulesets API; CI badges in README; LF
DCO app cross-check; dependabot alerts visible.

## I. Documentation system

| # | Finding | Status |
| --- | --- | --- |
| 1 | Docs-freshness promise broken at scale (Node 20 vs 22, INDEX "ADR-0001…0006", decided-but-open questions, placeholder dates) | **fixed** — sweep 2026-12-09 + docs-freshness gate |
| 2 | Signing rule decorative (every doc "unsigned", rule says unsigned docs can't be referenced) | open — key provisioning |
| 3 | Discoverability unenforced | **fixed** — check-discoverability.sh |
| 4 | Version/date metadata unvalidated | **fixed** — frontmatter gate |

Raw material: RFC 2119/8174, Diátaxis, Google Developer Style Guide, Vale,
CommonMark spec.

Verifier: lychee (already in CI), Vale prose lint, a docs-site build with
broken-link checks, a docs-engineer review pass.

## Top 10 highest-leverage gaps (2026-12-09, with status)

1. ~~Unprotected main~~ → T-repo-003 in progress (human; ruleset API verification added to checklist).
2. ~~Unsigned `type` + zero vectors~~ → T-proto-006 done; T-proto-002 ready.
3. ~~Docs-freshness broken~~ → sweep done; gate live.
4. ~~Rotation window undecided~~ → T-proto-007 ready.
5. ~~CI vs governance contradiction~~ → commitlint fixed; SHA pins; sign job deferred with recorded decision.
6. ~~Sortition never run + broken statistics~~ → T-mod-002 done (PASS).
7. ~~Decorative signing~~ → open (needs key provisioning; recorded).
8. ~~Registry unenforced/drifting~~ → re-vet applied; schema gate live.
9. ~~Federation unproven~~ → R6 + interop checklist; live interop tests remain P1.
10. ~~Threat-model actions unscheduled~~ → T-identity-002/003 + T-sec-001 tracked.
