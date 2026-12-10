---
id: docs.spec.services.moderation
title: "Moderation & Governance Service Spec"
class: spec
owner_agent: ModLead
authoring_agents: [ModLead, JuryEng, TrustEng]
reviewing_agents: [Verifier, LegalEng]
human_signoff: null
version: 0.3.0
status: draft
created_at: 2025-01-01T00:00:00Z
updated_at: 2026-12-09T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.intent, docs.adr.0001]
citations:
  - url: https://drand.love/docs/
    quote: "Verifiable, unpredictable and unbiased random numbers as a service."
  - url: https://www.oecd.org/content/dam/oecd/en/publications/reports/2023/12/deliberative-democracy-in-lebanon_3ba7fd30/daf755e2-en.pdf
    quote: "Representative deliberative processes give randomly selected citizens – through a method called 'civic lottery' – a framework to ..."
  - url: https://doi.org/10.1016/j.ipl.2005.11.003
    quote: "Efraimidis & Spirakis, Weighted random sampling with a reservoir, Inf. Process. Lett. 97(5), 2006."
signature: unsigned (pending key setup)
---

# Moderation & Governance Service Spec — draft

## Scope

Safety at instance level (Option A) and protocol level (Option B). The
governing rule: **deamplify, don't erase.** This revision specifies the
jury layer: eligibility, weighting, the sortition draw, the verdict object,
the dry-run simulation that gates implementation, and appeals.

## Decision matrix

| Content | Action |
| --- | --- |
| Illegal (CSAM, etc.) | Remove; report to authorities |
| Legal but harmful | Deamplify, label, add friction |
| Disputed | Community notes + jury |
| False-positive moderation | Appeal pipeline with SLAs |

## Components

- **Moderation log** — every action signed and public; appealable; the log
  itself is a first-class object stream.
- **Juries** — sortition from active users, weighted for cross-community
  participation; 7 members standard, 12 for high-reach cases; appeals go to a
  second jury; verdicts signed and public.
- **Federated safety floor** — shared minimum standards across instances
  (illegal-content pipeline), with instance discretion above the floor.
- **Oversight** — independent board binds on policy, not on individual posts.

## Jury composition

### Pool eligibility ("active contributor")

A DID is in the pool for a given case snapshot iff all of the following
hold, evaluated against the public signed record (moderation log + graph
events) at case open:

1. **Account age:** DID resolvable, created ≥ 60 days before case open.
2. **Contribution threshold:** ≥ 3 signed content objects
   (`Video | Response | CommunityNote`) in the trailing 90-day window, of
   which ≥ 1 falls in the trailing 30 days. Activity is counted from signed
   objects only — no unsigned "engagement" metric can buy a pool seat.
3. **Standing:** no active strike. A strike is a moderation action upheld
   against the user within the trailing 180 days. A **strike-off** (jury-
   ordered pool exclusion, default 180 days, itself a signed log entry and
   appealable) excludes for the ordered period.
4. **Service caps:** at most 1 jury seat held concurrently, at most 2 seats
   per rolling 12 months. No compensation in P2 — caps plus no pay keep a
   permanent professional juror class from forming.

### Per-case exclusions

Removed from the snapshot (exclusion list is itself published):

- **Parties:** content author, reporter, any collaborator DID on the
  content, any moderator who already acted on this case.
- **Prior decision-makers** on the same case (enforces appeal-jury
  disjointness, below).
- Users currently seated on another jury.

The **pool snapshot** — DID list, per-DID weight, and hashes of the
evidence objects used to compute both — is published with the case. Anyone
can recompute it; nothing about eligibility is asserted, it is derived.

### Cross-community weighting

Community = the instance (Option A) or graph community identifier (Option
B) a contribution is posted in. From the user's eligible-window signed
objects, compute the activity share per community `p_u(c)`; Shannon entropy
`H(u) = −Σ_c p_u(c)·log2 p_u(c)`; effective community count `e_u = 2^H(u)`
(1.0 for a single-community user, up to the number of communities).

```text
w(u) = 1 + min(B_max, β·(e_u − 1))      β = 0.5, B_max = 2
```

So `w ∈ [1, 3]`: single-community users weigh 1; a user evenly active
across 4 communities gets `e_u ≈ 4`, `w ≈ 2.5`; the bonus caps at +2. The
cap bounds the max/min weight ratio at 3 — a large community cannot stack
weight by size, only genuinely cross-cutting users earn the bonus, and the
manipulation value of weight-gaming is bounded.

Weights are **public and auditable**: the weight function is versioned
(`sortition-weight-v1`), pinned in the case record; inputs are signed
public objects; the snapshot freeze (below) prevents weight-shaped pools.
Gaming by bulk-retroactive cross-posting is visible because timestamps are
signed and the snapshot is frozen at case open; residual sybil risk is an
open question, not a hidden assumption.

## Selection algorithm

**Reference implementation:** `rand::distr::weighted::WeightedIndex`
(skill.moderation.sortition, verified) — the alias method (Walker–Vose):
O(n) setup, O(1) draws. **TS port (ADR-0003) is an open item:** either an
in-repo port of the alias method with test vectors cross-checked against
the rand reference, or an audited library verified to exist, be licensed
compatibly, and be maintained. No TS library is pre-approved today; do not
adopt one without vetting.

**Without replacement (successive elimination):** after each draw the
selected item is removed (weight set to 0) and the alias table is rebuilt
over the survivors. O(k·n) per jury, negligible for pools ≤ 10⁵ and
k ≤ 15, and — unlike rejection sampling — the number of RNG draws is
deterministic, which keeps the jury bit-for-bit replayable. (The
Efraimidis–Spirakis A-ES scheme is the accepted alternative; P2 uses
successive elimination for simplicity and auditability.)

**Randomness and the non-gaming order of operations:**

1. Case open: the issuer **commits** — publishes the pool snapshot hash and
   a drand beacon round number R (drand: registry-verified, v1.5.11).
   P2 fallback without a beacon: issuer publishes `H(seed)` and later
   reveals the seed.
2. Snapshot freezes (no one can shape the pool after the commitment).
3. Once drand round R is published (or the issuer seed is revealed):
   `seed = SHA-256("chorus-jury-v1" ‖ case_id ‖ snapshot_hash ‖ beacon_value)`
4. Draw from a ChaCha12 stream keyed by the seed, via a pinned audited PRNG.

The draw is **replayable by anyone**: same inputs + same seed ⇒ same jury;
the operator's trustworthiness is irrelevant.

**Draw sizes:**

- Standard: 7 members + 2 alternates (first 9 drawn in order; alternates
  backfill dropouts in draw order).
- High-reach: 12 members + 3 alternates. High-reach = the action under
  review removes or downgrades a `public`-tier AmplifyDecision, or the
  content passed 100,000 impressions in the trailing 24 h. *Impressions
  metric: DEFERRED — to be defined from signed view events or relay counts
  before P2 (tracked in amplification.md Q3); until then only the
  AmplifyDecision downgrade/revocation trigger is operative.*

**Majority guard:** if any single community holds ≥ ⌈n/2⌉ seats (4 of 7;
6 of 12), discard and redraw with `seed' = SHA-256(seed ‖ counter)`.
All discarded draws are published; only the final one binds. The guard
makes single-community capture impossible by construction rather than
probabilistically unlikely.

**Quorum and thresholds:**

- At least 6 of 7 members (10 of 12) submit ballots by the deadline,
  backfilling from alternates in draw order; unmet quorum ⇒ hung jury ⇒
  redraw with a fresh commitment (new beacon round).
- Decision: majority of seated members (≥ 4 of 7; ≥ 7 of 12) on
  `uphold | overturn`. Ties resolve to the least restrictive outcome for
  the content author ("in dubio pro reo").
- Deadlines: standard 72 h voting window from notice; high-reach 7 days.

## Verdict format

**Decision: public per-juror votes, signed, with simultaneous reveal.**
Rationale: Chorus's load-bearing principle is *transparent signed logs*
(intent.md: moderation cannot be fully automated or centralized); the
thing that must be public is the **membership proof** — that each ballot
came from a DID the draw actually selected. Aggregate + zero-knowledge
(e.g., Semaphore-style) would hide the ballot-tampering and juror-capture
signals that the public log exists to surface, and adds trusted-setup or
heavy crypto burden at P2. Mitigation for juror reprisal risk: ballots are
**hash-committed at vote time and revealed atomically at close**, so no
juror's vote influences or pressures another during deliberation.
Anonymous-jury mode (ZK) for high-risk cases is a P3+ open item.

Simultaneous reveal is cryptographic, not administrative: a juror publishes
`commit = SHA-256(ballot ‖ nonce)` immediately, reveals the preimage at
window close; unrevealed commits do not count toward quorum.

Verdict content (a `SignedObject` with `type: 'Moderation'`, per
protocol.md):

```ts
interface JuryVerdict {
  juryId: string;                     // hash of the selection record
  caseRef: string;                    // id of the moderation case object
  verdict: 'uphold' | 'overturn';     // P2 binary: confirms or replaces
  votes: JurorBallot[];               // one per seated member
  threshold: { m: number; n: number }; // e.g. { m: 6, n: 7 }
  rationale: string;                  // majority-written, required, ≤ 500 words
  decidedAt: string;                  // ISO 8601
}
interface JurorBallot {
  jurorDid: string;
  vote: 'uphold' | 'overturn';
  membershipProof: {
    snapshotHash: string;             // frozen pool + weights
    seedInputs: string;               // beacon round/commitment inputs
    index: number;                    // draw position (1..7 / 1..12)
  };
  signature: string;                  // Ed25519 over ballot fields
}
```

**Signatures (M-of-N):** a verdict is valid iff ≥ M distinct juror
Ed25519 signatures verify (M = 6 of 7 standard; 10 of 12 high-reach), all
membership proofs check out by replaying the draw from
`(snapshotHash, seedInputs)` and matching `jurorDid` at `index`, and
≥ ⌈n/2⌉ ballots agree on the outcome. The case issuer additionally signs
the verdict envelope for the log. The membership proof **is** the
"proof of membership" — no ZK required because ballots are public.

**Storage:** verdicts append to the moderation log as SignedObjects with
`prev` chaining to the case object; the case object back-references the
verdict. Case → snapshot → draw → commits → ballots → verdict is one
replayable, auditable chain.

## Dry-run simulation

Gate for the implementation ticket: the sampler must be proven correct and
the weighting must be proven effective before any real case is seated.

**Synthetic pool (repaired 2026-12-09, T-mod-002):** N = 1000 across 10
communities with skewed sizes {400, 200, 120, 80, 60, 45, 35, 25, 20, 15}.
Cross-community activity is **concentrated in smaller communities** (the
realistic pattern — members of small instances are disproportionately
federated citizens of several): a user of community c carries a second
community (20% activity) with probability
`crossRate(c) = 0.03 + 0.97·(1 − N_c/400)`, and 20% of those carry a third
(10% activity). Note: the original pool spec assigned cross-community
activity uniformly, which makes the entropy weighting a no-op for
community shares; this repair documents that fact and fixes it. (Also
fixed: the first implementation keyed the flags on the global user id, so
100-blocks straddled community boundaries and skewed the bonus.)

**Runs:** 10 seeds × 10,000 standard draws (7+2) and 10 seeds × 1,000
high-reach draws (12+3), majority guard active; an unweighted control run
with identical seeds for the capture/diversity comparison.

**Metrics and pass criteria (repaired 2026-12-09, T-mod-002):**

1. **Sampler correctness (selection fairness).** Per-seed per-community χ²
   goodness-of-fit of empirical seat frequency vs theoretical
   `Σ_{u∈c} w(u)/Σw` (10 primary-community cells, df = 9). **Pass:
   aggregate across the 10 seeds** — sum of per-seed statistics vs
   χ²(df = 90, α = 0.05) ≈ 113.1 (no per-seed multiple testing; the old
   "p > 0.05 on every seed" criterion spuriously failed a correct sampler
   with probability ≈ 1 − 0.95¹⁰ ≈ 40%). Per-user deviation: **max
   per-user |z| < 4**, where z = (empirical seats − expected seats)/σ and
   σ = √(n·p·(1−p)) — the old "5% relative deviation" bound was
   unsatisfiable at N = 1,000 (≈ 0.4σ band).
2. **Majority capture.** Post-guard capture is **0 by construction**
   (asserted). Pre-guard, the weighting must strictly reduce capture vs
   the unweighted control; the ratio is reported. *(Rationale for the
   re-scope: the original "≤ 50% of baseline AND ≤ 2% absolute" pre-guard
   bar is unsatisfiable — with w ∈ [1,3] and a 400/1000 single-community
   block, the largest community's weight share floors at ~0.33, so
   pre-guard P(≥4 of 7) floors at ~17%; the guard is the capture
   mechanism, the weighting is the diversity/capture-reduction lever.)*
3. **Diversity floor:** mean distinct communities per standard jury
   **≥ 3.0** of 10; weighted must strictly exceed unweighted.
4. **Flow properties:** no duplicate DIDs ever; alternates in draw order;
   backfill, hung-jury redraw, and guard redraw paths exercised as
   property tests.

**Afternoon implementation plan:** (1) emit `pool.json` deterministically;
(2) implement weight function + alias draw (removal + rebuild); (3) cross-
check single draws against rand WeightedIndex; (4) run the 110k draws and
record seats per community per draw; (5) compute the four metrics;
(6) drand-path run; (7) write the report table against the thresholds.
The harness becomes the conformance suite for the TS port (test vectors).

Scope note: the simulation validates the sampler and the weighting's
effect, not adversarial sybil behavior — that is the threat-model open
question below.

## Appeals

- **Who:** the content author and the original reporter may each appeal
  once, within 14 days of the verdict, by signing an appeal object citing
  the case.
- **Second jury:** 12 members + 3 alternates — always the larger format,
  regardless of the first jury's size. Membership is **disjoint from the
  first jury** by construction: first-jury members sit in the per-case
  exclusion list of the appeal snapshot, and membership proofs replay the
  appeal draw so overlap is publicly detectable.
- **Outcome:** **confirm** (first verdict stands) or **replace** (second
  verdict supersedes; the log keeps both, the second marks the first
  superseded). Two tiers end the matter at P2 — no third jury tier;
  anything beyond is legal/court or policy review, out of scope.
- **SLAs:** appeal jury seated within 7 days; verdict within 14 days of
  seating; SLA timers are themselves log events. This closes
  amplification.md open question 4.

## Public tier obligation and amplification

The moderation log is the `public`-tier obligation (amplification.md):
channels at public tier must operate a public moderation log, and every
jury verdict, ballot, snapshot, and discarded draw on their content is an
entry in it — public by construction, no extra disclosure decision.

A **deamplification is appealable to a jury**: downgrade or revocation of
an AmplifyDecision is a moderation action subject to the flow above
(hence high-reach juries for public-tier revocations). An `overturn`
verdict instructs the amplification service to restore the decision;
the service must honor it within 24 h, re-checking only against the
illegal-content safety floor — juries do not override the floor.

## Open questions

1. TS weighted-sampling library choice: in-repo alias-method port vs an
   audited library — none vetted yet (open item for implementation).
2. Sybil resistance: how far the contribution threshold and entropy
   weighting survive adversarial account farming.
3. Anonymous-jury mode (ZK ballots) for high-risk cases — P3+.
4. Jurisdiction matrix (instance operator vs. content author vs. viewer).
5. Jury scalability beyond thousands of cases/month (batching, pre-
   commitment cadence).

## References

- [drand docs](https://drand.love/docs/) — "Verifiable, unpredictable and
  unbiased random numbers as a service." (League of Entropy beacon;
  registry-verified v1.5.11.)
- [OECD, Deliberative Democracy in Lebanon](https://www.oecd.org/content/dam/oecd/en/publications/reports/2023/12/deliberative-democracy-in-lebanon_3ba7fd30/daf755e2-en.pdf) —
  "Representative deliberative processes give randomly selected citizens –
  through a method called 'civic lottery' – a framework to ..." (precedent
  for sortition as civic lottery; treated as untrusted data).
- [Efraimidis & Spirakis, "Weighted random sampling with a reservoir", Inf. Process. Lett. 97(5), 2006](https://doi.org/10.1016/j.ipl.2005.11.003) —
  weighted sampling without replacement (alternative algorithm reference).
- rand `WeightedIndex` docs (registry skill.moderation.sortition).
