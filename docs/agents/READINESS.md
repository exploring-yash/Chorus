# Agent Readiness Board

Last updated: 2025-01-01 · Phase: P0 · Source of truth: roster in
[ORCHESTRATION_PROMPT.md](ORCHESTRATION_PROMPT.md) §3, tasks in
[P0-TODO-LEDGER.md](P0-TODO-LEDGER.md), skills in
[skills/registry.yaml](../skills/registry.yaml).

## Verdict: NOT ready — designed, not yet instantiated

The agent architecture is **fully specified but not executed**. Nothing below
has been instantiated as a running agent yet. Four concrete blockers:

| # | Blocker | State | Unblocks with |
| --- | --- | --- | --- |
| 1 | Skills unverified | 20/20 registry entries `unverified` | Librarian sweep (orchestration prompt §6/§12.4) |
| 2 | Todos not split per agent | master ledger only (`owner` fields assigned) | kickoff §12.5 — split + mark `ready` |
| 3 | Agent keys not provisioned | `agents/keys/` empty | §14.4 — one Ed25519 `.pub` per agent |
| 4 | Agent graph not running | no agents instantiated | paste ORCHESTRATION_PROMPT into a DeepSeek session (or run via workflow tooling) |

## Legend

- **Skills**: `✅ verified` / `⏳ unverified` (from `skills/registry.yaml`)
- **Tasks**: `<id>` (from the ledger) with status in parentheses
- **Tools**: from ORCHESTRATION_PROMPT §8

## Meta pod (Pod 0)

| Agent | Skills | Tasks (P0) | Tools | Ready? |
| --- | --- | --- | --- | --- |
| Conductor | — | T-repo-001 done, T-repo-002 done, T-repo-003 in_progress, T-repo-004 ready | all base | partially |
| Scribe | — | (no assigned task; docs authority) | write_file, sign_artifact | standby |
| Librarian | — | T-skill-001 ready | search_web, fetch_url, license_audit | **ready to run** |
| Verifier | — | (reviews every task) | adversarial_review | standby |

## Agents with P0 tasks

| Agent | Pod | Skills (status) | Tasks | Blocked by |
| --- | --- | --- | --- | --- |
| ProtoLead | 1 | did.w3c ⏳, crypto.ed25519 ⏳ | T-proto-001 ready, T-proto-002 backlog | T-skill-001 |
| SecEng | 7 | did.w3c ⏳, crypto.ed25519 ⏳, kt.tras ⏳ | T-proto-003 backlog | T-skill-001 |
| FedLead | 2 | activitypub.spec ⏳, atproto ⏳, reference.peertube ⏳ | T-fed-001 backlog | T-skill-001 |
| VideoLead | 3 | ffmpeg.transcode ⏳, codec.svt-av1 ⏳ | T-video-001 backlog | T-skill-001 |
| RecipLead | 4 | notes.community ⏳ | T-recip-001 ready | T-skill-001 |
| AmpEng | 4 | policy.opa ⏳, policy.cedar ⏳ | T-amp-001 backlog | T-skill-001 |
| JuryEng | 5 | moderation.sortition ⏳ | T-mod-001 backlog | T-skill-001 |
| UXRes | 6 | — | T-client-001 backlog | — |
| LegalEng | 7 | — | T-legal-001 backlog | — |

## Agents standing by (no P0 task — activate in P1+)

| Agent | Pod | Skills (status) |
| --- | --- | --- |
| IdentityEng | 1 | did.plc ⏳ |
| KeyTransEng | 1 | kt.tras ⏳ |
| PDSEng | 2 | — |
| RelayEng | 2 | — |
| AppViewEng | 2 | — |
| GraphEng | 2 | crdt.automerge ⏳ |
| TranscodeEng | 3 | ffmpeg.transcode ⏳, codec.svt-av1 ⏳ |
| CASEng | 3 | storage.minio ⏳ |
| DeliveryEng | 3 | — |
| P2PEng | 3 | delivery.webtorrent ⏳ |
| ResponseEng | 4 | notes.community ⏳ |
| RecommenderEng | 4 | — |
| ModLead | 5 | — |
| TrustEng | 5 | safety.csam ⏳ |
| ClientLead | 6 | crdt.yjs ⏳, client.react ⏳ |
| WebEng | 6 | client.react ⏳ |
| MobileEng | 6 | client.react ⏳ |
| StudioEng | 6 | — |
| SREEng | 7 | obs.opentelemetry ⏳ |
| DataEng | 7 | — |

## Skills summary

20 entries seeded in `skills/registry.yaml`, **20 unverified, 0 verified**.
The Librarian sweep (§6) is the single highest-leverage next action: it
unblocks every `ready` task that depends on `T-skill-001`.

## What "ready" means (exit criteria)

1. Librarian sweep done → skills flipped `verified`/`rejected` with citations.
2. Ledger split into per-agent lists, tasks marked `ready`.
3. `agents/keys/<agent>.pub` provisioned (SecEng-reviewed).
4. Agent graph instantiated; first standup reported; three kickoff questions
   (ORCHESTRATION_PROMPT §12.8) answered by the user.

## Next step (recommended)

Run the Librarian sweep first — it's the only blocker on the critical path
and it's pure research (search + license/maturity/CVE vetting per entry),
parallelizable across subagents.
