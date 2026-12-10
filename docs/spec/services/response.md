---
id: docs.spec.services.response
title: "Response Service Spec"
class: spec
owner_agent: RecipLead
authoring_agents: [RecipLead, ResponseEng]
reviewing_agents: [Verifier, ModLead]
human_signoff: null
version: 0.2.0
status: draft
created_at: 2025-01-01T00:00:00Z
updated_at: 2026-12-09T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.intent, docs.spec.protocol]
citations:
  - url: https://www.courdecassation.fr/system/files/pdf_bulletins/Bulletin_civil_2026-1_1785247204.pdf
    quote: "que toute personne nommée ou désignée dans un service de communication au public en ligne dispose d'un droit de réponse"
  - url: https://www.gwlr.org/wp-content/uploads/2012/08/76-4-Youm.pdf
    quote: "The responsible editor and publisher of a periodical printed work are obliged to publish the reply …"
  - url: https://www.bbc.co.uk/editorialguidelines/guidance/right-of-reply
    quote: "When our output makes allegations of wrongdoing, iniquity or incompetence or lays out a strong and damaging critique of an individual or institution the presumption is that those criticised should be given a 'right of reply'"
  - url: https://www.spj.org/wp-content/uploads/2024/08/spj-code-of-ethics.pdf
    quote: "Diligently seek subjects of news coverage to allow them to respond to criticism or allegations of wrongdoing."
  - url: https://rm.coe.int/as-cult-regulating-content-moderation-on-social-media-to-safeguard-fre/1680b2b162
    quote: "The real novelty, introduced by the Article 21 DSA, is the possibility for users to select a certified out-of-court dispute settlement body …"
  - url: https://www.oversightboard.com/faq/
    quote: "exercises independent judgment and makes binding decisions on what content should be allowed on Facebook and Instagram."
  - url: https://raw.githubusercontent.com/twitter/communitynotes/d573c5ecc38c6a36a4b9df882e6586d0d902f00d/documentation/contributing/writing-notes.md
    quote: "To keep note quality high and prevent spam, there's a limit to the number of note proposals contributors can write in a 24 hour period."
  - url: https://blog.youtube/news-and-events/new-tools-to-shape-conversations-in/
    quote: "Pinned comments: promote a specific comment by pinning it to the top of your feed."
signature: unsigned (pending key setup)
---

# Response Service Spec — draft

## Scope

The reciprocity layer. Comments are replaced by typed, signed response
objects. This is Chorus's load-bearing differentiator — see intent.md.

## Response types

| Type | Purpose |
| --- | --- |
| TextResponse | Plain reply |
| VideoResponse | Video reply (quote-video) |
| Correction | Claim-level correction with citations |
| RightOfReply | Posted by the subject of a video; pinned with equal prominence |
| CommunityNote | Crowd context, ranked for cross-perspective helpfulness |
| Question / Answer | Q&A pair; unanswered questions stay visible |

## Design points

- Responses live on the author's instance, are mirrored to the video's
  instance and subscribers' instances; all copies are signed, so a host
  cannot silently delete them. Hiding is logged publicly.
- Ranking default is **not** engagement-optimized: citation quality,
  cross-community agreement, author track record, recency; RightOfReply
  always on top.
- Community notes: cross-perspective ranking (bridging-based), not simple
  upvotes — notes helpful to only one side rank low.

## Interfaces

- `post(response) -> SignedObject`
- `list(videoId, filter) -> [Response]` (mirrored, eventually consistent)
- `rank(videoId, algorithmId) -> [Response]` (pluggable)

## Right-of-reply eligibility

This section makes the reciprocity contract (intent.md) operational: who may
claim the pinned reply slot, how a claim is made, and what happens when a
claim is disputed. Eligibility applies to **every** video, independent of
amplification tier; the public tier merely makes *operating* the mechanism a
condition of reach (§7). Scope note: this covers eligibility and dispute
handling only; CommunityNote ranking is a separate concern (verified
reference: skill.notes.community).

### 1. Who is a subject

1.1 **Mention = presumptive subject.** A DID listed in the video manifest's
`mentions` block (protocol.md §3) is a *presumptive* subject of that manifest
version. "Presumptive" means: eligible to claim without pre-approval, but the
claim remains contestable (§5).

1.2 **Organizations and communities.** An organization that holds a DID and
is mentioned has the same presumptive status as a person. A community is
eligible only through a DID it controls (e.g., its coordinating
organization's DID) that is mentioned; a community name with no controlling
DID follows the name path (§2.4).

1.3 **Impersonation risk of unverified DIDs.** Mention-based eligibility
proves *control of the mentioned DID*, never real-world identity. The creator
controls the mention list, so a mention is read strictly as the creator's
claim "this video is about the controller of DID X":

- A claimant who controls the mentioned DID is eligible by construction; no
  real-world identity check is performed or needed for the cryptographic fact.
- A real person named in the video but whose DID was not mentioned is **not**
  eligible via someone else's DID; they use the name path (§2.4), which
  requires identity attestation.
- Impersonation of a real person via a DID they do not control is therefore
  only possible on the name path, where attestation and moderation apply
  (§2.4, §4.1, §5).
- Mention-spam (mentioning many DIDs to farm slots, or to harass by
  spotlighting) is a moderation offense; enforcement actions are signed and
  public (moderation.md).

### 2. Claim flow

2.1 **The claim object.** The subject posts a signed `RightOfReply`
(SignedObject, protocol.md §2). `author` must equal the mentioned DID; target
is a video id — never another response (§4.3). Verification of the signature
against the DID's current or rotated signing key (protocol.md invariant 1)
**is** the proof of control: self-attestation is automatic, because the
claimant signs with the mentioned key.

2.2 **Payload.** `{ videoId, manifestVersion, mentionRef, basis,
replyText? | replyVideo? }` where `basis` is `mention` (DID path) or `name`
(§2.4). The signature covers the whole payload, including the assertion that
the mention refers to the claimant.

2.3 **DID path: auto-eligible.** A valid claim against a manifest mention
pins provisionally immediately after verification (§3), subject to the abuse
rules (§4.1) and contest window (§5).

2.4 **Name path: video names a person/org without a DID.** The claimant posts
a `RightOfReply` with `basis: name` plus an identity attestation from an
attestation service binding the DID to the named real-world identity.
Name-path claims are **not** auto-eligible: the moderation service confirms
the attestation before pinning (72 h target). *Dependency:* this attestation
capability is not yet specified in identity.md — P1 task for IdentityEng;
Option A interim is WebFinger/instance-based verification. **Gate:** until
T-identity-001 ships, name-path claims are `blocked` in the claim flow —
clients must not present the DID path and the name path as equivalent
eligibility. The precedent for covering "named or designated" subjects is
French law (see Precedents, LCEN).

2.5 **One slot per subject.** Each mentioned DID holds at most one pinned
slot per video version, however many times it is mentioned.

### 3. Prominence rules

3.1 **Pinned above all other responses.** The RightOfReply renders at the top
of the reciprocity panel, above TextResponse, VideoResponse, Correction,
CommunityNote, and Q&A, regardless of ranking signals (client.md watch page).

3.2 **Equal prominence.** The pinned reply is presented at the same surface
and typographic weight as the video's own claims: same page, expanded by
default (no collapse-by-default), excluded from algorithmic down-ranking, and
neither creator nor host may bury it. Hiding is logged publicly (Design
points above).

3.3 **All conforming clients.** Rendering the pinned slot is a conformance
requirement, enforced by a client conformance test suite (P1). A client that
suppresses or buries the pin is non-conforming.

3.4 **Interop degradation (Option A).** The RightOfReply is published as an
ActivityPub object (`Note`/`Video`, `inReplyTo` = the video,
`chorus:responseType = RightOfReply` extension) and appears in the video's
`replies` collection. Non-conforming ActivityPub clients (e.g., Mastodon)
therefore show it as an ordinary reply in the thread: visible and signed,
losing only the pin and badge. Degradation is graceful by design — the reply
is never invisible. (Interop-by-observation only, per skill.activitypub.spec
and the reference-only skill.reference.peertube.)

### 4. Abuse resistance

4.1 **Claim-spam.** Auto-eligibility is confined to mentioned DIDs, so the
spam surface is bounded by what creators themselves mention. Additional
controls: one active pinned claim per video per subject (§2.5); a default cap
of 10 active claims per DID per rolling 30 days (draft value, tunable after
abuse modeling); and a relevance rule — the reply must respond to the video's
claims, not unrelated promotion. Off-topic pins are demoted by the moderation
service on report; repeated abuse revokes the right-of-reply privilege for
that DID, as a signed, appealable moderation-log entry. Precedent for
reputation-based rate limits: Community Notes (see Precedents).

4.2 **Retaliatory replies.** The creator cannot demote, edit, or pin over the
subject's slot; creator rebuttals are ordinary responses ranked below it. The
subject's own reply remains fully subject to the content rules of
moderation.md (illegal → remove; legal-but-harmful → deamplify/label), so the
slot is not an unmoderated megaphone in either direction.

4.3 **Reply-of-reply loops.** `RightOfReply` targets a video id only, never
another Response; replies to a RightOfReply are ordinary TextResponse /
VideoResponse and can never pin. With one slot per subject per video, pin
stacking and reply-of-reply loops are structurally impossible.

4.4 **Who arbitrates.** Option A: the instance moderation service, with every
action signed and public (moderation.md). Option B: plural, competing
moderation services, mirroring the amplification-service model. Either party
may escalate any contest to a jury (§5.2 L2).

### 5. Dispute path (creator contests a claim)

5.1 **Contestable grounds.** Only three: (a) *misidentification* — "I didn't
mean that person/DID"; (b) *impersonation* — the name-path attestation is
wrong (§2.4); (c) *abuse* — off-topic, spam, or content-rule violations
(§4.1). The *content* of a genuine subject's reply is speech, not a
contestable fact; it can only be moderated under the rules of moderation.md.

5.2 **Escalation ladder** (all objects signed; deadlines are SLA targets that
auto-escalate when missed):

| Step | Actor | Action | Timebox |
| --- | --- | --- | --- |
| L0 Notice | Creator | Post signed `ClaimContest { claimId, grounds, evidence }`; claimant notified | 0–72 h for claimant response, revision, or withdrawal; resolution → signed close-out |
| L1 Moderation | Moderation service | Rules on eligibility/abuse; decision signed + published in the moderation log | ≤ 7 days; missed deadline auto-escalates to L2 |
| L2 Jury | Sortition jury | 7 members, cross-community weighted; 12 when the video holds a public-tier AmplifyDecision (moderation.md). Verdict signed and public; binds pin status within Chorus (unpin / keep / demote to name path) — it does not bind real-world courts. Appeals go to a second jury; one appeal only; second verdict final at protocol level | ≤ 21 days |

`ClaimContest` is a new object type for protocol.md §3 (or an explicit
`Moderation` subtype) — cross-spec action for ProtoLead (T-proto-004).

5.3 **Status quo during disputes.** A contested slot stays pinned with a
visible "disputed" badge linking the public dispute record. Removal before
adjudication would recreate the exact harm right of reply exists to fix, so
the slot is removed only by a signed verdict or a completed abuse action —
consistent with the deamplify-don't-erase rule (moderation.md).

### 6. Lifecycle

6.1 **Expiry.** The pinned slot is valid for 90 days from pin time, aligned
with the AmplifyDecision expiry cadence (amplification.md). Expiry unpins;
the RightOfReply object itself is permanent (signed objects are never
deleted) and continues to appear under normal ranking.

6.2 **Renewal.** The claimant re-signs to renew during the final 14 days; no
re-eligibility check beyond the mention still being present in the current
manifest. A right of reply is a timely remedy: an unrenewed, decade-old pin
must not outrank the live record.

6.3 **Manifest versioning.** Eligibility is scoped to a manifest version
(the claim records `manifestVersion`). On manifest edit:

- *Mention dropped* → the pin persists for a 14-day grace period, then
  unpins (claimant notified); the claimant may switch to the name path if the
  video still names them.
- *Mention kept* → the pin persists; the claimant may post a revised reply
  targeting the new manifest version, the old reply remaining in history.
- *New mentions* → newly presumptive subjects get the standard 90-day slot
  from their claim.
- *Anti-gaming*: an edit that removes a mention while a contest or jury is
  open does not unpin until the verdict — the manifest cannot be used to shed
  a live dispute.

### 7. Integration with the amplification service

7.1 **Obligation check.** The public-tier obligation "right-of-reply enabled"
(amplification.md reach tiers) is verified from the signed event stream, not
self-attestation alone: for a channel's videos at public reach — (a) every
manifest carries a `mentions` block (an explicit empty `mentions: []` is
allowed and counts as operating the mechanism); (b) no video-level
right-of-reply opt-out; (c) no overdue contests against the channel
(§5.2 timeboxes); (d) adverse verdicts implemented.

7.2 **Signed snapshot.** The AmplifyDecision's `obligations` field carries a
signed `responseEligibility` snapshot (status, last-checked manifest and
claim ids) issued by the response service; recommender policy engines
consume it. This resolves part of amplification.md open question 2: the
mechanism is proven by a signed feed plus spot checks.

7.3 **Failure mode.** A channel that does not maintain the mechanism loses
public reach — deamplified, not erased (moderation.md).

## Precedents & citations

External precedents are design references, not legal obligations — Chorus is
not bound by foreign press laws, but their mechanisms (timely reply, same
venue, binding arbitration) are the proven shape of this problem.

- France, LCEN art. 6 IV (right of reply online): [Cour de cassation,
  Bulletin civil 2026-1](https://www.courdecassation.fr/system/files/pdf_bulletins/Bulletin_civil_2026-1_1785247204.pdf) —
  "que toute personne nommée ou désignée dans un service de communication au
  public en ligne dispose d'un droit de réponse" (any person *named or
  designated* in an online public communication service has a right of
  reply — the basis for §2.4's name path).
- Germany, Länder press laws (Hamburg Press Act §11): [GWLR 76-4
  (2012)](https://www.gwlr.org/wp-content/uploads/2012/08/76-4-Youm.pdf) —
  "The responsible editor and publisher of a periodical printed work are
  obliged to publish the reply …" (publisher must publish; the reply cannot
  be refused — basis for auto-pin + status-quo-ante in §5.3).
- BBC Editorial Guidelines, Right of Reply: [BBC Editorial
  Guidelines](https://www.bbc.co.uk/editorialguidelines/guidance/right-of-reply) —
  "When our output makes allegations of wrongdoing, iniquity or incompetence
  or lays out a strong and damaging critique of an individual or institution
  the presumption is that those criticised should be given a 'right of
  reply', that is, given a fair opportunity to respond to the allegations."
- US journalistic standard: [SPJ Code of
  Ethics](https://www.spj.org/wp-content/uploads/2024/08/spj-code-of-ethics.pdf) — "Diligently seek subjects of
  news coverage to allow them to respond to criticism or allegations of
  wrongdoing."
- EU DSA art. 21, out-of-court dispute settlement (escalation-ladder
  precedent): [Council of Europe
  report](https://rm.coe.int/as-cult-regulating-content-moderation-on-social-media-to-safeguard-fre/1680b2b162) —
  "The real novelty, introduced by the Article 21 DSA, is the possibility
  for users to select a certified out-of-court dispute settlement body …".
- Binding third-party arbitration precedent: [Meta Oversight Board
  FAQ](https://www.oversightboard.com/faq/) — "exercises independent
  judgment and makes binding decisions on what content should be allowed on
  Facebook and Instagram."
- Rate-limit precedent: [Community Notes contributor guide
  (writing-notes.md)](https://raw.githubusercontent.com/twitter/communitynotes/d573c5ecc38c6a36a4b9df882e6586d0d902f00d/documentation/contributing/writing-notes.md) —
  "To keep note quality high and prevent spam, there's a limit to the number
  of note proposals contributors can write in a 24 hour period."
- Pin prominence precedent (inverted here: the subject pins, not the
  creator): [YouTube official blog, "New tools to shape conversations in
  your comments section"](https://blog.youtube/news-and-events/new-tools-to-shape-conversations-in/) —
  "Pinned comments: promote a specific comment by pinning it to the top of
  your feed."

## Open questions

1. Attestation service for name-path claims does not exist yet (identity.md
   dependency; Option A interim: WebFinger/instance verification).
2. Claim rate-limit parameters (10 claims / 30 days default) need abuse
   modeling, not just defaults.
3. Jury capacity for contest cases (extends moderation.md's sortition
   scalability question).
4. Mirror availability when the author's instance is down (cross-instance
   read-through).
5. Anti-brigading for notes and Q&A (cost to post? reputation weighting?).
6. Response size limits (text length, video reply duration).
