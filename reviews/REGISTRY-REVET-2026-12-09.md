---
id: reviews.registry-revet-2026-12-09
title: "Skills Registry Delta Re-vet (2026-10-16 → 2026-12-09)"
class: review
status: done
signature: unsigned (pending key setup)
---

# Registry Delta Re-vet — 2026-12-09

The 2026-10-16 sweep verdicts were re-checked after 53 days against npm
dist-tags, crates.io, PyPI, GitHub releases/advisories, GitLab/Framagit,
NVD (pubStartDate=2026-10-16, every hit desc-verified) and OSV. All
findings applied to [skills/registry.yaml](../skills/registry.yaml)
(task T-repo-007).

## Critical follow-ups (before any P1 code builds on them)

| # | Entry | Finding | Action taken |
| --- | --- | --- | --- |
| 1 | `skill.delivery.webtorrent` | CVE-2026-124582 path traversal, public exploit, **unfixed in v3.0.21 and master** ("not planned", issue #3012) | **flipped verified → re-vet**; mitigation recorded (path sanitization + sandboxed writes) |
| 2 | `skill.policy.opa` | pinned 1.21.2 missed four security fixes: bundle-signature bypass (GHSA-g2pf-6v5v-qcc8), decimal-compare (GHSA-pf4h-74fx-87r6), zstd panic (CVE-2026-116591), interned-set mutation (GHSA-3286-9922-cjp3) | pin → v1.23.2; opa-wasm npm staleness noted |
| 3 | `skill.reference.peertube` | 8.3.1 misses the High cross-instance takeover fix (8.3.2, GHSA-5j4v-77rx-h5qg); v9.0.0 ships security fixes disclosed only 2026-12-15 | caveat strengthened; **re-vet on/after 2026-12-15** (T-skill-003) |
| 4 | `skill.storage.minio` | CVE-2026-122267 (8.8, SigV4 unsigned-header bypass — fixed only in AIStor-line), CVE-2026-113466 (hard-coded key, public exploit; NVD: "no longer supported") | reference-only strengthened; no security maintenance on the open edition |
| 5 | `skill.ffmpeg.transcode` | CVE-2026-137908 (SVT-AV1 wrapper leak) fixed only in 9.1 | pin → 9.1 (min 9.0.3; LTS 8.1.4) |
| 6 | `skill.moderation.sortition` | rand 0.10.5 fixes `WeightedIndex::update_weights` overflow panic/silent-wrap; drand pin was stale (v1.5.11 → v2.1.9) | pin rand → 0.10.5; drand v2 API flagged for re-vet |
| 7 | `skill.obs.opentelemetry` | three Nov-2026 JS advisories (resources host detector PATH, http-instrumentation leak CVE-2026-128080, fetch/xhr credential leak) | pin → 2.12.1 (or 3.1.2, Node ≥ 22.15) |
| 8 | `skill.client.react` | no new CVEs; repo moved facebook/react → react/react | source_url updated |

## Version bumps (no verdict change)

FFmpeg 9.1 · SVT-AV1 4.3.0 · OPA 1.23.2 · Cedar 4.15.0 (crate + wasm) ·
rand 0.10.5 · OTel JS 2.12.1/3.1.2 · @noble/ed25519 3.3.0 · Trillian
1.8.1 · @did-plc/lib 1.0.0 (breaking, review before consumption).

## Notes

- WebTorrent is the first `re-vet` status in the registry — the status is
  now documented in skills/README.md and enforced by
  tools/check-registry.mjs.
- Every entry now carries a quarterly `review_by` date; the next full
  delta re-vet is due 2027-03-09 (PeerTube sooner, 2026-12-16).
- Methodology caveat: NVD keyword searches are noisy — every hit above was
  individually desc-verified; three advisories (OPA GHSA-3286-9922-cjp3,
  PeerTube GHSA-5j4v-77rx-h5qg, Cedar GHSA-m84h-6f26-p3p7) have no CVE ids
  yet as of 2026-12-09.
