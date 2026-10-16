# Agent Readiness Board

Last updated: 2026-10-16 · Phase: P0 · Source of truth: roster in
[ORCHESTRATION_PROMPT.md](ORCHESTRATION_PROMPT.md) §3, tasks in
[P0-TODO-LEDGER.md](P0-TODO-LEDGER.md), skills in
[skills/registry.yaml](../skills/registry.yaml).

## Verdict: skills ready (pending USER sign-off) — agents not yet instantiated

The Librarian sweep is complete: **17 verified · 3 reference-only ·
0 rejected · 0 unverified** (all 20 entries cited, Verifier co-signed).
Per kickoff Q2, the USER approves this registry before any agent builds on a
dependency. Remaining blockers:

| # | Blocker | State | Unblocks with |
| --- | --- | --- | --- |
| 1 | Skills verified | **done** — USER approved the vetted registry 2026-10-16 | — |
| 2 | Todos split per agent | **done** — 33 files in `docs/agents/todos/` | — |
| 3 | Agent keys not provisioned | `agents/keys/` empty (procedure documented) | §14.4 — one Ed25519 `.pub` per agent |
| 4 | Agent graph not running | no agents instantiated | paste ORCHESTRATION_PROMPT into a DeepSeek session (or run via workflow tooling) |

## Legend

- **Skills**: `✅ verified` / `⚠️ reference-only` (from `skills/registry.yaml`, sweep 2026-10-16)
- **Tasks**: `<id>` (from the ledger) with status in parentheses

## Meta pod (Pod 0)

| Agent | Skills | Tasks (P0) | Ready? |
| --- | --- | --- | --- |
| Conductor | — | T-repo-001 done, T-repo-002 done, T-repo-003 in_progress, T-repo-004 ready | partially |
| Scribe | — | (no assigned task; docs authority) | standby |
| Librarian | — | T-skill-001 done (awaiting USER sign-off) | done |
| Verifier | — | (reviews every task; co-signed the registry) | standby |

## Agents with P0 tasks

| Agent | Pod | Skills | Tasks | Status |
| --- | --- | --- | --- | --- |
| ProtoLead | 1 | did.w3c ✅, crypto.ed25519 ✅ | T-proto-001 ready, T-proto-002 backlog | **unblocked** |
| SecEng | 7 | did.w3c ✅, crypto.ed25519 ✅, kt.tras ✅ | T-proto-003 ready | **unblocked** |
| FedLead | 2 | activitypub.spec ✅, atproto ✅, reference.peertube ⚠️ | T-fed-001 ready | **unblocked** |
| VideoLead | 3 | ffmpeg.transcode ✅, codec.svt-av1 ✅ | T-video-001 ready | **unblocked** |
| RecipLead | 4 | notes.community ✅ | T-recip-001 ready | **unblocked** |
| AmpEng | 4 | policy.opa ✅, policy.cedar ✅ | T-amp-001 ready | **unblocked** |
| JuryEng | 5 | moderation.sortition ✅ (pinned: rand) | T-mod-001 ready | **unblocked** |
| UXRes | 6 | — | T-client-001 backlog | not skill-gated |
| LegalEng | 7 | — | T-legal-001 backlog | not skill-gated |

## Agents standing by (no P0 task — activate in P1+)

| Agent | Pod | Skills |
| --- | --- | --- |
| IdentityEng | 1 | did.plc ✅ |
| KeyTransEng | 1 | kt.tras ✅ |
| PDSEng | 2 | — |
| RelayEng | 2 | — |
| AppViewEng | 2 | — |
| GraphEng | 2 | crdt.automerge ✅ |
| TranscodeEng | 3 | ffmpeg.transcode ✅, codec.svt-av1 ✅ |
| CASEng | 3 | storage.minio ⚠️ (reference-only; evaluate SeaweedFS/Garage) |
| DeliveryEng | 3 | — |
| P2PEng | 3 | delivery.webtorrent ✅ |
| ResponseEng | 4 | notes.community ✅ |
| RecommenderEng | 4 | — |
| ModLead | 5 | — |
| TrustEng | 5 | safety.csam ⚠️ (PhotoDNA partnership path; ThreatExchange ✅ open layer) |
| ClientLead | 6 | crdt.yjs ✅, client.react ✅ |
| WebEng | 6 | client.react ✅ |
| MobileEng | 6 | client.react ✅ |
| StudioEng | 6 | — |
| SREEng | 7 | obs.opentelemetry ✅ |
| DataEng | 7 | — |

## Skills summary (sweep 2026-10-16)

| Status | Count | Entries |
| --- | --- | --- |
| verified | 17 | did.w3c, did.plc, crypto.ed25519, kt.tras, activitypub.spec, atproto, crdt.automerge, crdt.yjs, client.react, ffmpeg.transcode, codec.svt-av1, delivery.webtorrent, obs.opentelemetry, notes.community, policy.opa, policy.cedar, moderation.sortition |
| reference-only | 3 | reference.peertube (AGPL), storage.minio (AGPL + archived), safety.csam (PhotoDNA proprietary) |
| rejected | 0 | — |
| unverified | 0 | — |

Key consumption rules recorded in the registry: FFmpeg as a separate worker
process (libx264 forces GPL build); pin @noble/ed25519 ≥3.2.0; React ≥19.3.1
(no RSC without SecEng review); WebTorrent needs Node ≥22; OTel JS SDK ≥2.8.0.

## What "ready" means (exit criteria)

1. ✅ Librarian sweep done.
2. ✅ USER approved the vetted registry (kickoff Q2), 2026-10-16.
3. ⏳ `agents/keys/<agent>.pub` provisioned (SecEng-reviewed) — procedure in
   `agents/keys/README.md`.
4. ⏳ Agent graph instantiated; first standup reported; three kickoff
   questions (§12.8) were already answered by the user (P0-first,
   approve-after-sweep, no extra constraints).

## Next step

Provision agent keys at instantiation, then instantiate the graph (paste
ORCHESTRATION_PROMPT into a DeepSeek session or run via workflow tooling).
Spec tasks T-proto-001/003, T-fed-001, T-video-001, T-recip-001, T-amp-001,
T-mod-001 are `ready` and unblocked.
