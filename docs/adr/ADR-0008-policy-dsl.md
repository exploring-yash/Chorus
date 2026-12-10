---
id: docs.adr.0008
title: "Amplification policy DSL"
class: adr
owner_agent: AmpEng
authoring_agents: [AmpEng]
reviewing_agents: [Verifier]
human_signoff: null
version: 1.0.0
status: accepted
created_at: 2026-10-16T00:00:00Z
updated_at: 2026-12-09T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.services.amplification, docs.adr.0003]
citations:
  - url: https://registry.npmjs.org/@cedar-policy/cedar-wasm
    quote: '"dist-tags":{"latest":"4.13.0"} … "4.13.0":"2026-09-15T21:41:33.458Z" … "license":"Apache-2.0" (registry metadata, retrieved 2026-10-16)'
  - url: https://registry.npmjs.org/cedar-wasm
    quote: '"unpublished":{"time":"2024-01-21T15:15:11.095Z","versions":["3.0.0","3.0.901","3.0.902"]}'
  - url: https://registry.npmjs.org/@open-policy-agent/opa-wasm
    quote: '"dist-tags":{"latest":"1.10.0"} … "1.10.0":"2024-11-08T11:09:13.869Z" … "license":"Apache-2.0" (registry metadata, retrieved 2026-10-16)'
  - url: https://www.openpolicyagent.org/docs/latest/wasm/
    quote: "there are a number of built-in functions that are not, and probably won't be natively supported in Wasm (e.g., http.send). Built-in functions that are not natively supported can be implemented in the host environment (e.g., JavaScript)."
  - url: https://www.openpolicyagent.org/docs/latest/policy-testing/
    quote: "OPA also gives you a framework that you can use to write tests for your policies."
  - url: https://raw.githubusercontent.com/cedar-policy/cedar/main/cedar-wasm/README.md
    quote: "An implementation of various cedar functions to enable developers to write typescript and javascript applications using Cedar and wasm."
  - url: https://raw.githubusercontent.com/cedar-policy/cedar/main/README.md
    quote: "You can use Cedar's validator to check that Cedar policies are consistent with a declared schema which defines your application's authorization model."
  - url: https://raw.githubusercontent.com/cedar-policy/cedar-spec/main/README.md
    quote: "This repository contains the formalization of Cedar and infrastructure for performing differential randomized testing (DRT) between the formalization and Rust production implementation"
  - url: https://docs.cedarpolicy.com/
    quote: "Cedar doesn't use the schema when evaluating an authorization request. Instead, it uses the schema to validate the policies only when you create or update them."
  - url: https://docs.cedarpolicy.com/policies/syntax-operators.html
    quote: "Binary operator that compares two datetime operands and evaluates to true if the left operand is numerically greater than or equal to the right operand."
  - url: https://osv.dev/vulnerability/CVE-2024-8260
    quote: "OPA SMB Force-Authentication"
  - url: https://osv.dev/vulnerability/CVE-2025-46569
    quote: "OPA server Data API HTTP path injection of Rego"
signature: unsigned (pending key setup)
---

# ADR-0008: Amplification policy DSL

## Context

ADR-0001 makes amplification a separate, revocable, conditional privilege; the
amplification spec defines three cumulative reach tiers, per-tier obligations,
and a signed AmplifyDecision ("no decision = no public reach"), and leaves the
policy DSL open (spec Q1). ADR-0003 commits us to TypeScript-first services
with signed JSON interfaces. P2 runs a policy engine per instance; P4 may
promote decisions to a protocol primitive across multiple amplification
services — so deterministic, reproducible decisions matter, not just
convenience. The public tier's "one active reciprocity mechanism" is a dynamic
external check over signed evidence, not static data.

Facts verified as of 2026-10-16 (skill registry, npm, docs):

- OPA in TypeScript: the official SDK is @open-policy-agent/opa-wasm — latest
  1.10.0, published 2024-11-08 (~23 months behind OPA core 1.21.x); ~1 MB
  unpacked; Apache-2.0. @styra/opa is a server driver, not an embedded
  runtime. OPA's external-data mechanism http.send is "not, and probably
  won't be natively supported in Wasm", so host code must implement dynamic
  checks either way.
- Cedar in TypeScript: @cedar-policy/cedar-wasm 4.13.0, published 2026-09-15
  (same day as the cedar-policy crate v4.13.0); typed bindings plus a
  ./nodejs subpackage; ~13 MB wasm module. The unscoped cedar-wasm npm name
  is dead (unpublished 2024-01-21); the maintained package is scoped.
- Cedar is the only candidate with a formal specification: a Lean
  formalization with differential randomized testing against the production
  Rust implementation, and evaluation is a pure function of policies +
  entities + request ("Cedar doesn't use the schema when evaluating an
  authorization request"). Datetime comparison operators cover expiry.
- Security: OPA CVE-2024-8260 (fixed 0.68.0) and CVE-2025-46569 (fixed
  1.4.0), both closed in the current line; the cedar-policy core crate has no
  CVEs (cedar-java-only advisories), per skills/registry.yaml (Verifier
  co-signed).

## Decision

**Use Cedar as the amplification policy DSL, embedded in-process via
@cedar-policy/cedar-wasm, wrapped in a thin purpose-built TypeScript evidence
layer.** Hybrid: Cedar is the pure decision gate; TypeScript compiles signed
evidence into entities; we do not build a purpose-built language.

Consumption from TypeScript:

1. policy/ holds schema.cedar (entity types Channel, Mechanism, Tier;
   actions Amplify, Appeal) and the tier policies; CI validates policies
   against the schema via the cedar CLI (cedar-policy-cli crate), and the
   service re-validates at startup via the wasm binding.
2. Evidence layer (TS): for each AmplifyRequest, read signed Chorus records
   (moderation log, right-of-reply, notes, Q&A), verify signatures, compute
   obligation-status booleans; serialize entities.json plus the request
   {principal, action, resource, context}.
3. Evaluate via cedar-wasm (PolicySet → AuthorizationCall → Response); log
   {policySetHash, entitiesHash, request, decision}; sign the
   AmplifyDecision. Default-deny: no permit → no decision.

Working reciprocity mechanism check: implemented in the evidence layer, not
in Cedar. TS queries recent signed activity for each accepted mechanism,
verifies signatures and a recency window, and sets mechanismsActive (non-empty
set) and lastVerifiedAt on the Channel entity; the Cedar policy gates on
`resource has mechanismsActive && !(resource.mechanismsActive.isEmpty())`.
Because every input is serialized and logged with the decision, any node can
re-run the exact evaluation with no network access — the property P4 needs.

Migration stance to P4: the Cedar policy set, schema, and entities JSON are
plain signed data — they become the portable decision artifact; the
AmplifyDecision embeds the policy-set hash so any amplification service can
re-verify against the cedar-spec formalization. Revisit OPA only if the
protocol later needs computation-rich policy; the evidence layer isolates the
engine so a swap stays bounded.

## Consequences

- Deterministic, reproducible, third-party-verifiable decisions: formal
  semantics, DRT against the production implementation, pure evaluation over
  (policies, entities, request), and deny-by-default matching "no decision =
  no public reach".
- The gate stays small and reviewable; budgets, velocity caps, and scoring
  stay in audited TS per ADR-0003, structurally discouraging policy drift.
- Costs: Cedar has no loops/recursion — all computed quantities must arrive
  as entity attributes; the ~13 MB wasm module is server-only (never shipped
  to web clients); the JS glue is young (2024) though version-locked to a
  high-download crate — mitigate by pinning versions and keeping the engine
  behind the evidence layer.

## Rejected alternatives

- OPA/Rego (embedded via opa-wasm): its main extensibility feature,
  http.send, is unavailable in WASM, so dynamic checks land in host code
  anyway — but without Cedar's formal semantics; the npm SDK lags the core
  by ~2 years; Rego's generality invites computation into the gate; and it
  carries a fixed-but-real CVE history. Revisit only for a server-side OPA
  with bundle delivery.
- Purpose-built DSL: owning parser, evaluator, tooling, and a security
  review for two maintainers; no formal analysis; weakest story for
  federated verifiers. The purpose-built evidence layer (TS) survives; a
  purpose-built language does not.

## Open items

1. Spec Q2: the concrete "working reciprocity mechanism" evidence schema and
   spot-check cadence — the evidence layer depends on it. **Tracked
   (2026-12-09):** on P2, the policy engine must ship `entities.json`/
   decision fixtures, and CI re-runs `{policySetHash, entitiesHash, request}
   → decision` as test vectors (amplification.md Q2 carries the pointer).
2. Spec Q3/Q4: expiry/renewal cadence and the appeals state machine (states,
   deadlines) referenced by the tier policies.
3. Policy-set versioning and content hash in AmplifyDecision for
   cross-instance re-verification (align with SignedObject); P4 protocol
   distribution stays out of P2 scope.
