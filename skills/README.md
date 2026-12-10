# Chorus Skills Registry

Skills are reusable capability modules: upstream libraries, specs, or
patterns with a known license and maturity. Agents and humans prefer
registered skills over reinventing (see
[docs/agents/ORCHESTRATION_PROMPT.md](../docs/agents/ORCHESTRATION_PROMPT.md) §6).

## Status values

- `verified` — vetted, cited, Verifier co-signed; safe to build on. Every
  entry carries a quarterly `review_by` date.
- `re-vet` — a new finding (CVE, license change, archival) invalidated a
  previous verdict; do not build on it until re-vetted (the `license_note`
  explains the trigger and any interim mitigation).
- `reference-only` — license or ops reasons forbid vendoring; study/interop
  only, with caveats recorded.
- `rejected` — vetted and excluded; reason recorded.
- `unverified` — needs vetting (should be empty after a completed sweep).

The `tools/check-registry.mjs` CI job validates the registry shape and
status vocabulary. The delta re-vet of 2026-12-09 is recorded in
[reviews/REGISTRY-REVET-2026-12-09.md](../reviews/REGISTRY-REVET-2026-12-09.md).

## Contributing

Each verified entry is a mergeable PR: add `citations` (URL + quote),
license analysis, and maturity evidence; change `status: verified`; list the
Verifier in `verified_by`; set `review_by` to a date ≤ 90 days out. Flag
GPL/AGPL dependencies for legal review — they are not automatically
rejected, but they must be justified.

The registry lives in [registry.yaml](registry.yaml).
