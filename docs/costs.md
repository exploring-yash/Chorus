---
id: docs.costs
title: "Video Pipeline Cost Model"
class: spec
owner_agent: VideoLead
authoring_agents: [VideoLead]
reviewing_agents: [Verifier, SREEng]
human_signoff: null
version: 0.1.0
status: draft
created_at: 2026-10-16T00:00:00Z
updated_at: 2026-10-16T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.services.video-pipeline, docs.spec.intent, docs.adr.0002]
citations:
  - url: https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonEC2/current/us-east-1/index.json
    quote: "This pricing list is for informational purposes only. All prices are subject to the additional terms included in the pricing pages on http://aws.amazon.com." (extracted, us-east-1 Linux shared: c7g.xlarge $0.145/hr, c7g.2xlarge $0.29/hr, c7g.4xlarge $0.58/hr, vt1.3xlarge $0.65/hr, vt1.6xlarge $1.30/hr)
  - url: https://aws.amazon.com/ec2/spot/
    quote: "Save up-to 90% on On-Demand Prices – Amazon EC2 Spot Instances – Amazon Web Services"
  - url: https://aws.amazon.com/ec2/instance-types/vt1/
    quote: "The accelerated H.264/AVC and H.265/HEVC codecs in the Xilinx…" (VT1 = Xilinx Alveo U30 media accelerators; H.264/HEVC only)
  - url: https://developers.cloudflare.com/r2/pricing/
    quote: "Storage $0.015 / GB-month" (Standard); "There are no charges for egress bandwidth for any storage class."
  - url: https://www.backblaze.com/cloud-storage/pricing
    quote: "Enterprise-grade S3 compatible object storage starting at $6.95/TB/mo. Free egress up to 3x storage, no minimum fees, predictable pricing."
  - url: https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/us-east-1/index.json
    quote: "$0.023 per GB - first 50 TB / month of storage used" (Standard); "$0.004 per GB-Month of storage used in Glacier Instant Retrieval"; "$0.00099 per Gigabyte Month … (Deep Archive tier)"
  - url: https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonCloudFront/current/index.json
    quote: "$0.085 per GB - first 10 TB / month data transfer out" (US)
  - url: https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSDataTransfer/current/index.json
    quote: "$0.090 per GB - first 10 TB / month data transfer out beyond the global free tier"
  - url: https://bunny.net/docs/cdn/pricing
    quote: "Europe & North America $0.01/GB" (Standard tier); "First 500 TB $0.005/GB" (Volume tier)
  - url: https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AWSElementalMediaConvert/current/us-east-1/index.json
    quote: "$0.0075 per minute for HD, AVC/H.264, <=30 fps, Single pass HQ, Basic tier"; "$0.03/min - US East (N. Virginia) - HD, VP9, <=30 fps, Basic Tier"; "$0.084 per minute for HD, AV1, <=30 fps, Single pass HQ, Pro tier"
  - url: https://gitlab.com/AOMediaCodec/SVT-AV1/-/raw/master/Docs/Parameters.md
    quote: "Encoder preset, presets < 0 are for debugging. Higher presets means faster encodes, but with a quality tradeoff"
signature: unsigned (pending key setup)
---

# Video Pipeline Cost Model — draft

Pricing snapshot: **2026-10-16** (all citations retrieved 2026-10-16).
Horizon: the 18-month Option A window (ADR-0002); the lazy→eager switch
decision below is a P2/P3 gate.

## 1. Model inputs

### 1.1 Video profile and ladder (assumptions)

Reference video: 1080p30, 10 minutes. Source upload bitrate 8 Mbps
(assumption — typical phone/creator upload; 600 MB per 10 min). Three-rung
ladder, all 1080p30, per skill.ffmpeg.transcode (LGPL build, separate worker
process: H.264 via OpenH264/BSD-2 or hardware, VP9 via libvpx, AV1 via
libsvtav1 pinned ≥ v4.2.0):

| Rung | Codec | Bitrate | GB per video-minute | GB per 10-min video |
| --- | --- | --- | --- | --- |
| reach | H.264 (OpenH264) | 4.0 Mbps | 0.0300 | 0.300 |
| efficiency | VP9 (libvpx) | 3.0 Mbps | 0.0225 | 0.225 |
| premium | AV1 (SVT-AV1) | 2.0 Mbps | 0.0150 | 0.150 |
| source (kept for re-encode/provenance) | H.264 upload | 8.0 Mbps | 0.0600 | 0.600 |
| **total** | | 17 Mbps | **0.1275** | **1.275** |

Bitrates are documented assumptions (±30% sensitivity in §7).

### 1.2 Encode throughput (documented assumptions)

| Rung | Encoder | vCPUs | Assumed encode rate | vCPU-h per video-minute |
| --- | --- | --- | --- | --- |
| H.264 | OpenH264 | 4 (c7g.xlarge) | 45 fps @1080p | 0.044 |
| VP9 | libvpx realtime | 4 (c7g.xlarge) | 20 fps @1080p | 0.100 |
| AV1 | SVT-AV1 ≥4.2 preset 9 | 8 (c7g.2xlarge) | 40 fps @1080p | 0.100 |
| **total** | | | | **0.244** |

Assumption reasoning: OpenH264 ≈ x264-veryfast-class (roughly 2–4× realtime on
4 cores); libvpx VP9 realtime mode is single-pass and conservative at ~20 fps;
SVT-AV1 at preset 9 (fast end of the 0-13 preset range — see citation) is
multi-threaded and ~40 fps on 8 modern cores at 1080p. No authoritative
per-codec pricing exists, so these are marked assumptions; §7 shows a ±50%
swing does not change any conclusion.

### 1.3 Instance prices (cited, us-east-1)

| Instance | On-demand | vCPU | $ per vCPU-hour |
| --- | --- | --- | --- |
| c7g.xlarge | $0.145/hr | 4 | $0.03625 |
| c7g.2xlarge | $0.290/hr | 8 | $0.03625 |
| vt1.3xlarge (1× Alveo U30) | $0.650/hr | 12 + H.264/HEVC ASIC | n/a |

Spot: AWS advertises "up to 90%" off on-demand; this model budgets a
conservative **60% spot discount → $0.0145/vCPU-h** (documented assumption;
spot prices are dynamic and not published as a rate card). Per-video-min
transcode cost = 0.244 vCPU-h × $/vCPU-h:

| Mode | $ per video-minute | $ per 10-min video |
| --- | --- | --- |
| on-demand (c7g) | $0.00886 | $0.089 |
| **spot @60% (baseline)** | **$0.00354** | **$0.035** |
| hardware H.264 (VT1) — one rung only | $0.00068 | $0.0068 |

VT1 math (assumption): AWS claims 8 concurrent 1080p60 streams per U30 card;
at 1080p30 we assume 16 concurrent streams → $0.65/hr ÷ 60 ÷ 16 = $0.00068
per stream-minute. Result: VT1 H.264 ≈ OpenH264-on-spot — not worth a second
fleet for VOD; revisit only for live (§7). Cross-check (managed): AWS
MediaConvert for the same ladder = $0.0075 (H.264) + $0.03 (VP9) + $0.084
(AV1) = **$1.22 per 10-min video**, ~35× our spot cost; self-hosted FFmpeg
workers buy ~35× headroom in exchange for ops we already carry.

## 2. Storage

GB per video-minute (from §1.1) × $/GB-month:

| Store (tier) | $/GB-month | $ per video-minute per month | $ per 10-min video per month |
| --- | --- | --- | --- |
| Backblaze B2 (always-hot) | $0.00695 | $0.00089 | $0.0089 |
| Cloudflare R2 Standard | $0.015 | $0.00191 | $0.0191 |
| Cloudflare R2 IA (30-day min) | $0.010 | $0.00128 | $0.0128 |
| AWS S3 Standard | $0.023 | $0.00293 | $0.0293 |
| AWS S3 Standard-IA | $0.0125 | $0.00159 | $0.0159 |
| AWS S3 Glacier Instant | $0.004 | $0.00051 | $0.0051 |
| AWS S3 Glacier Flexible | $0.0036 | $0.00046 | $0.0046 |
| AWS S3 Deep Archive (90-day min) | $0.00099 | $0.00013 | $0.0013 |

Per skill.storage.minio: MinIO is reference-only; this model assumes any
S3-compatible store behind a CDN. B2/R2/S3 are the priced references;
SeaweedFS/Garage are self-host options whose cost is hardware, out of scope
here. Tiering rule (§6): after 90 days with no views, move source to the
coldest class and drop warm rungs (they are re-derivable from source).

## 3. Egress and P2P

Per-GB egress prices (cited): Bunny Standard $0.01 (EU/NA), Bunny Volume
$0.005 (first 500 TB), CloudFront $0.085 (first 10 TB US), AWS internet out
$0.09 (first 10 TB), **Cloudflare R2 $0 (free egress, any class)**, B2 free
≤ 3× average storage then $0.01.

Bytes per view (assumptions): 7 min average watch of the 10-min video;
rendition mix 50% VP9 / 30% AV1 / 20% H.264 → weighted 2.9 Mbps → **0.152 GB
per view**. 1,000 views = 152 GB.

P2P offload model (documented assumptions): P2P only serves *concurrent*
viewers; the long tail stays CDN. Assume 50% of views happen with ≥2
concurrent viewers (warm traffic) and the swarm offloads 20/40/60% of that
warm traffic → effective offload of total egress = 10/20/30%. Peers earn
bandwidth credits budgeted at 30% of the CDN price of offloaded bytes
(assumption), so net savings = 70% of gross:

| Effective offload | GB served by peers (1,000 views) | Gross saved (Bunny std) | Net saved | CDN egress bill |
| --- | --- | --- | --- | --- |
| 0% (long-tail only) | 0 | $0 | $0 | $1.52 |
| 10% | 15.2 GB | $0.15 | $0.11 | $1.42 |
| 20% | 30.5 GB | $0.30 | $0.21 | $1.31 |
| 30% | 45.7 GB | $0.46 | $0.32 | $1.20 |

Note: on a zero-egress CDN (R2) P2P saves $0 in egress — its value there is
latency and sovereignty, not cost. On metered egress (CloudFront $0.085/GB)
the same 30% offload saves $2.72/video net — see §7.

### 3.1 API request and fill costs (added 2026-12-09)

The 2-second CMAF segment choice means ~300 segments × 3 rungs ≈ 900
objects per video. On S3-backed stores the lazy path adds per-view GET
fees: S3 charges $0.0004 per 1k GET and $0.005 per 1k PUT (AWS price-list
rows, same citations as §1/§2). A 1,000-view video therefore pays roughly
$0.36 in S3 GET fees on the lazy path (R2/B2 charge no request fees —
another reason they are the P1 choices). Origin-fill egress is the second
missing line: CDN cache misses pull from the origin store; on B2 that
egress is free only up to 3× average storage, then $0.01/GB. The model
treats CDN-served bytes as free-at-edge; at high miss rates (cold long
tail) up to the full egress amount can reappear as fill. Both lines are
tracked in T-video-002, together with the segment-size tradeoff (larger
segments cut request fees and raise first-view latency — the 2 s choice
was never justified against this axis).

**Re-pricing cadence:** this snapshot is dated 2026-10-16. DataEng re-prices
the model quarterly against the AWS Price List API and the R2/B2/Bunny
pricing pages; the next re-price is due 2027-01 (tracked in T-video-002).

## 4. Lazy vs eager

Costs per 10-min upload at spot (per-video-minute: H.264 $0.00064, VP9
$0.00145, AV1 $0.00145):

| Policy | Transcode per upload | First-view experience |
| --- | --- | --- |
| Eager (all 3 rungs at upload) | $0.035 always | instant, all codecs |
| Lazy (rungs on first request, cached) | $0.007 expected* | instant H.264, seconds for VP9/AV1 |
| **Hybrid (recommended): eager H.264 + lazy VP9/AV1** | **$0.010 expected*** | instant H.264, seconds for VP9/AV1 |

*Assumptions: 35% of small-creator uploads ever get a view; a viewed video
requests ~60% of ladder rungs (lazy) / ~40% of the premium pair (hybrid).
Lazy full = $0.035 × 0.35 × 0.60 = $0.007; hybrid = $0.0064 + $0.029 × 0.35
× 0.40 = $0.010.

Lazy is workable because CMAF/fMP4 segments (2 s) are encoded incrementally:
the first segments are ready seconds after job start, so first-view latency
is queue + 2–3 segment encodes (~5–15 s), not full-video time. Jobs must be
per-segment resumable so a spot interruption loses ≤ 2 s of work. Keep a
pre-warmed pool of 1–2 workers so queue latency stays low.

Decision threshold (documented): the *only* pure-cost difference is transcode
spent on uploads nobody watches. Eager wastes C_E × P(0 views) = $0.035 × 0.65
= **$0.023 per upload — equal to ~15 views' worth of egress**. So:

- **Fleet rule:** stay lazy while the share of uploads that reach ≥1 view is
  below ~80% (waste ≤ $0.007/upload). Switch to full eager when the instance's
  upload base matures (median expected views per video ≥ ~50 and most uploads
  get watched), or when amplification requires instant full-ladder.
- **Per-video promotion:** eagerly complete all rungs when a video hits **≥ 50
  lifetime views** or is amplified/announced. Transcode is ≤ $0.036 either
  way; the threshold is a latency knob, not a cost knob.

**Recommendation for P1: lazy-dominant hybrid** — eager H.264 rung at upload
(every video instantly playable, ~18% of ladder compute), VP9/AV1 on first
request with CAS caching, promotion at ≥ 50 views/amplification. Saves ~70%
of transcode spend vs eager while eliminating the lazy policy's only real
risk (a cold video being unplayable). Re-evaluate the fleet switch at P2/P3
using the rules above.

## 5. Per-active-user-per-month

Assumptions: user uploads 2 videos/month (10 min each) and watches 30
videos/month (7 min average watch).

| Line (month 1 → month 12 steady state) | Eager | Hybrid (P1) |
| --- | --- | --- |
| Transcode | $0.071 | $0.021 |
| Storage added/mo: 2.55 GB → 30.6 GB cumulative | R2 $0.038 → $0.459; B2 $0.018 → $0.213 | same |
| Egress 4.57 GB (Bunny std; 20% eff P2P: $0.039) | $0.046 | $0.046 |
| **Total, month 12 (R2 + Bunny std)** | **$0.57** | **$0.52** |
| Total, month 12 (B2 + Bunny std) | $0.32 | $0.27 |
| Total, month 12 (R2 + zero-egress) | $0.53 | $0.48 |

A 1,000-active-user instance costs ≈ $320–570/month — a single VPS +
object-store budget. Storage overtakes transcode within months (it is 6×
transcode by month 12) unless tiered.

## 6. Worked example — 10-minute 1080p upload, 1,000 views, year 1

| Line | Cost |
| --- | --- |
| Transcode (spot, eager) | $0.035 |
| Storage (R2 warm, 12 mo) | 1.275 GB × $0.015 × 12 = $0.23 |
| Storage (tiered: 90 days warm, then Deep Archive) | $0.019×3 + $0.0013×9 = $0.069 (+ $0.02/GB restore if revived) |
| Egress 152 GB (Bunny std, no P2P) | $1.52 |
| Egress with 20% eff P2P offload | $1.31 |
| Egress (CloudFront $0.085) | $12.94 |
| Egress (R2, free) | $0 |
| **Total year 1 (spot + R2 warm + Bunny std)** | **≈ $1.79** |

Shares: egress 85%, storage 13%, transcode 2% — the intent.md constraint
(storage + egress dominate) holds, and explains why CAS + P2P are mandatory.
Marginal delivery cost ≈ $0.0015/view; a 1M-view video is ≈ $1,500 of egress.

## 7. Sensitivity — what breaks the model

1. **Egress pricing.** Everything rides on $0.01/GB (Bunny) or $0 (R2). Forced
   onto metered egress at CloudFront rates, the example's egress goes $1.52 →
   $12.94 (8.5×) and P2P becomes the dominant lever (30% eff offload saves
   $2.72/video net). If zero-egress vendors change policy, re-price the whole
   model before any other knob.
2. **AV1 hardware adoption.** AV1 is 41% of ladder compute. Cheap AV1 HW encode
   removes lazy's biggest compute item; near-universal AV1 *decode* would let
   us drop the VP9 rung (−33% of ladder bytes → −25-30% of storage/egress).
   Both push toward eager + a leaner ladder. Revisit at P2.
3. **Storage growth.** Warm storage grows 2.55 GB/user/month with no tiering;
   by month 12 it is 6× transcode and rising — the per-user line that grows
   forever. The 90-day tiering rule (§2) is load-bearing, and Deep Archive
   restore ($0.02/GB) + re-transcode ($0.035) stays cheaper than warm storage.
4. **Bitrate assumptions.** ±30% on ladder bitrates moves storage and egress
   (the two dominant lines) proportionally — the only assumption class that
   materially moves the totals.
5. **Spot volatility.** If the 60% spot assumption fails, transcode triples
   ($0.035 → $0.089/video) — still ≤ 2% of the worked example. Transcode is
   never the breaking line; egress and storage are.

## 8. Decisions for P1 (summary)

- Storage: B2 or R2 Standard as warm store; S3 Deep Archive (or equivalent
  cold class) after 90 days of no views.
- Delivery: Bunny Standard tier (or R2 free egress) with WebTorrent P2P assist
  on warm content; credits budgeted at 30% of offloaded CDN price.
- Transcode: spot c7g (xlarge/2xlarge), FFmpeg LGPL separate worker process,
  H.264/OpenH264 + libvpx VP9 + SVT-AV1 ≥ 4.2.0.
- **Lazy-dominant hybrid, promotion at ≥ 50 views or amplification; fleet
  switch to eager when ≥ 80% of uploads get viewed (P2/P3 gate).**
