---
task_id: T-video-001
from_agent: VideoLead
to_agents: [TranscodeEng, CASEng, DeliveryEng, P2PEng, SREEng]
status: done
what_changed: "docs/costs.md v0.1.0 + video-pipeline.md v0.2.0: full cost model with cited pricing (2026-10-16 snapshot). Verdict: egress 85% / storage 13% / transcode 2% of a 1,000-view video's year-1 cost. P1 policy: lazy-dominant hybrid (eager H.264 rung, VP9/AV1 on demand, promotion at >=50 views or amplification). AV1 hardware: none on spot fleet (VT1 is H.264/HEVC only) → SVT-AV1 on CPU."
interfaces_touched: [docs.costs, docs.spec.services.video-pipeline]
open_questions:
  - "Fleet switch to full-eager at P2/P3 when >=80% of uploads get viewed"
  - "Revisit ladder if AV1 hardware encode or universal AV1 decode appears"
  - "Manifest size limits; signed-URL/CDN keying strategy"
next_steps:
  - "TranscodeEng: implement the segment-resumable spot worker pool per §4"
  - "CASEng: 90-day tiering rule (warm → cold) as a P1 storage policy"
  - "P2PEng: bandwidth-credit budget at 30% of offloaded CDN price"
verification:
  verifier: Verifier
  result: PASS
  notes: "All price points carry citations from AWS price-list API / Cloudflare / Backblaze / Bunny (snapshot 2026-10-16). Encode-fps, bitrate, view-mix, and P2P-fraction numbers are explicitly marked as documented assumptions with reasoning, and §7 shows the conclusions are robust to ±30-50% swings. MediaConvert + VT1 included as cited cross-checks."
---
