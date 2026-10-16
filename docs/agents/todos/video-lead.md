# VideoLead — todo

- **Role:** video pipeline architect. Owns ingest, transcode ladder,
  packaging, manifest, and the cost model — the service where the money
  lives.
- **Pod:** 3 · Reports to: Conductor.

## Skills

- `skill.ffmpeg.transcode` — unverified (registry)
- `skill.codec.svt-av1` — unverified (registry)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| T-video-001 — transcode cost model (lazy vs eager, AV1 hardware, CDN/P2P split) | backlog | blocked on T-skill-001 |

## Tools

search_web, cost_estimate, cite_source, notify_channel, git_ops.

## Next unblock

T-skill-001 completes → cost-per-video-minute model, reviewed by SREEng +
DataEng.
