# TranscodeEng — todo

- **Role:** transcode engineer. Owns FFmpeg workers, the codec ladder, and
  spot-instance orchestration.
- **Pod:** 3 · Reports to: VideoLead.

## Skills

- `skill.ffmpeg.transcode` — ✅ verified (registry; LGPL build via libvpx/libsvtav1/OpenH264; libx264 forces GPL → separate process)
- `skill.codec.svt-av1` — ✅ verified (registry; pin ≥ v4.2.0)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| (none) | standby until P1 | Transcode farm lands in P1 |

## Tools

transcode_test, search_web, run_code, git_ops.

## Next unblock

Skills verified (FFmpeg build-path rule recorded). Transcode farm lands in
P1 after T-video-001's cost model.
