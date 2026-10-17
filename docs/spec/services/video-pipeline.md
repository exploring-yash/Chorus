---
id: docs.spec.services.video-pipeline
title: "Video Pipeline Spec"
class: spec
owner_agent: VideoLead
authoring_agents: [VideoLead, TranscodeEng, CASEng, DeliveryEng]
reviewing_agents: [Verifier, SREEng]
human_signoff: null
version: 0.2.0
status: draft
created_at: 2025-01-01T00:00:00Z
updated_at: 2026-10-16T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.protocol]
citations: []
signature: unsigned (pending key setup)
---

# Video Pipeline Spec — draft

## Scope

Ingest → transcode → content-addressed storage → delivery. This service is
where the money lives: storage and egress dominate cost, so the design is
CAS + P2P hybrid, not optional.

## Flow

```text
Upload → Ingest API → Transcode farm → CAS → Manifest (signed) → Announce
```

## Components

- **Ingest API** — resumable, chunked (5 MB), SHA-256 per chunk, signed upload intents.
- **Transcode farm** — queue-driven workers; codec ladder: H.264 (reach floor) / VP9 (efficiency) / AV1 (premium, optional); CMAF/fMP4, 2s segments, IDR-aligned.
- **CAS** — content-addressed store (S3-compatible); dedup across users; tiering: hot SSD/edge, warm HDD, cold archival.
- **Manifest** — signed JSON: renditions, thumbnails, captions, chapters, mentions (DIDs of subjects → right-of-reply eligibility).
- **Delivery** — CDN for hot content; P2P assist (WebRTC/WebTorrent) for warm content; client picks by latency/cost/privacy.

## Cost model

The full model — per-video-minute and per-active-user tables, the lazy-vs-eager
decision, worked example, and citations — lives in [docs/costs.md](../../costs.md).
Operating rules it imposes on this pipeline:

- **Storage and egress dominate** (intent.md): a 10-minute 1080p video watched
  1,000 times costs ≈ $1.80 in year 1 — egress ≈ 85%, storage ≈ 13%, transcode
  ≈ 2%. CAS dedup and P2P assist are cost policy, not optional features.
- **Transcode runs on spot c7g instances** (≈ $0.035 per 10-min ladder at a
  budgeted 60% spot discount); FFmpeg stays a separate LGPL worker process
  (H.264 via OpenH264, VP9 via libvpx, AV1 via SVT-AV1 ≥ 4.2.0).
- **P1 transcoding policy: lazy-dominant hybrid.** Eagerly encode the H.264
  reach rung at upload (instant playability, ~18% of ladder compute); encode
  VP9/AV1 rungs on first request — CMAF segments make first-view latency
  seconds, not minutes — and cache them in the CAS. Promote a video to full
  eager at ≥ 50 lifetime views or on amplification. Revisit full-eager fleet
  at P2/P3 when ≥ 80% of uploads get viewed (docs/costs.md §4).
- **P2P assists only concurrent (warm) traffic**; the long tail is CDN-only.
  Bandwidth credits owed to peers are budgeted at ~30% of the CDN price of
  offloaded bytes. On zero-egress CDNs P2P is a latency/sovereignty feature,
  not a cost feature.

## Open questions

1. ~~Lazy vs. eager~~ **Resolved (2026-10-16):** lazy-dominant hybrid for P1 —
   eager H.264 rung, VP9/AV1 on demand, promotion at ≥ 50 views or
   amplification; fleet switch criteria in docs/costs.md §4.
2. ~~AV1 hardware-encode availability~~ **Resolved (2026-10-16):** none on the
   mainstream spot fleet as of 2026-10-16 — VT1's Xilinx U30 accelerators are
   H.264/HEVC only. P1 uses SVT-AV1 ≥ 4.2.0 on c7g CPUs; re-evaluate when
   hardware AV1 encode appears (docs/costs.md §7).
3. Manifest size limits; chapter/caption schema.
4. Signed URL expiry and cache-busting vs. CDN keying strategy.
