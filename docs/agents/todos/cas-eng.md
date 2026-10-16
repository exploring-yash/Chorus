# CASEng — todo

- **Role:** storage engineer. Owns the content-addressed store, Merkle
  manifests, and storage tiering (hot/warm/cold).
- **Pod:** 3 · Reports to: VideoLead.

## Skills

- `skill.storage.minio` — ⚠️ reference-only (registry; AGPL-3.0-only, repo archived, source-only distribution; evaluate SeaweedFS/Garage)

## P0 tasks

| Task | Status | Notes |
| --- | --- | --- |
| (none) | standby until P1 | CAS lands with the P1 video pipeline |

## Tools

search_web, run_code, cost_estimate, git_ops.

## Next unblock

MinIO is reference-only: run a CAS backing-store evaluation (SeaweedFS,
Garage, or an S3-compatible managed service) before the P1 video pipeline;
results land in T-video-001.
