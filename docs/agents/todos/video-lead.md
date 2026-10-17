# VideoLead — todo

- **Role:** video pipeline architect. Owns ingest, transcode ladder,
  packaging, manifest, and the cost model — the service where the money
  lives.
- **Pod:** 3 · Reports to: Conductor.

## Skills

- `skill.ffmpeg.transcode` — ✅ verified (registry; LGPL build path, separate-process rule)
- `skill.codec.svt-av1` — ✅ verified (registry; BSD-3-Clause-Clear + AOM patent grant)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-video-001 — transcode cost model (lazy vs eager, AV1 hardware, CDN/P2P split) | done | docs/costs.md; handoff docs/handoffs/T-video-001.md |

## Tools

search_web, cost_estimate, cite_source, notify_channel, git_ops.

## Next unblock

Skills verified. Cost-per-video-minute model, reviewed by SREEng + DataEng.
