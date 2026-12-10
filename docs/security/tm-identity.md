---
id: docs.security.tm-identity
title: "Threat Model: Identity"
class: threat-model
owner_agent: SecEng
authoring_agents: [SecEng]
reviewing_agents: [Verifier]
human_signoff: null
version: 0.1.0
status: draft
created_at: 2026-10-16T00:00:00Z
updated_at: 2026-10-16T00:00:00Z
supersedes: null
superseded_by: null
related: [docs.spec.services.identity, docs.spec.protocol]
citations:
  - url: https://raw.githubusercontent.com/did-method-plc/did-method-plc/main/website/spec/v0.1/did-plc.md
    quote: "The PLC server provides a 72hr window during which a higher authority rotation key can 'rewrite' history, clobbering any operations (or chain of operations) signed by a lower-authority rotation key."
  - url: https://raw.githubusercontent.com/did-method-plc/did-method-plc/main/website/spec/v0.1/did-plc.md
    quote: "Some trust is required in the PLC server. Its attacks are limited to: Denial of service: rejecting valid operations, or refusing to serve some information about the DID; Misordering: In the event of a fork in DID document history, the server could choose to serve the 'wrong' fork."
  - url: https://raw.githubusercontent.com/did-method-plc/did-method-plc/main/website/spec/v0.1/did-plc.md
    quote: "When verifying signatures, the above encoding requirements must be enforced strictly, with non-canonical encodings or 'High-S' values rejected as invalid. Otherwise, it would be possible for the signature encoding to be modified (thus modifying the operation's CID) without invalidating the signature."
  - url: https://raw.githubusercontent.com/did-method-plc/did-method-plc/main/website/spec/v0.1/did-plc.md
    quote: "The PLC server does not cross-validate alsoKnownAs or service entries in operations. This means that any DID can 'claim' to have any identity, or to have an active account with any service (identified by URL). This data should *not* be trusted without bi-directionally verification."
  - url: https://raw.githubusercontent.com/did-method-plc/did-method-plc/main/README.md
    quote: "Control over a did:plc identity rests in a set of reconfigurable rotation keys pairs. These keys can sign update operations to mutate the identity (including key rotations), with each operation referencing a prior version of the identity state by hash."
  - url: https://raw.githubusercontent.com/google/keytransparency/master/README.md
    quote: "Key Transparency provides a lookup service for generic records and a public, tamper-proof audit log of all record changes. While being publicly auditable, individual records are only revealed in response to queries for specific IDs."
  - url: https://raw.githubusercontent.com/google/keytransparency/master/README.md
    quote: "Key Transparency was inspired by CONIKS and Certificate Transparency."
  - url: https://thehackernews.com/2024/02/mastodon-vulnerability-allows-hackers.html
    quote: "Due to insufficient origin validation in all Mastodon, attackers can impersonate and take over any remote account."
  - url: https://discourse.atmosphere.community/t/pds-level-account-level-disaster-recovery-planning-for-lost-rotation-keys-and-broken-did-plc-documents/965
    quote: "If you loose both PDS_RECOVERY_DID_KEY and PDS_PLC_ROTATION_KEY_K256_PRIVATE_KEY_HEX you are indeed hosed."
  - url: https://api.github.com/repos/google/keytransparency
    quote: '"archived":true, "pushed_at":"2021-07-05T06:39:36Z"'
signature: unsigned (pending key setup)
---

# Threat Model: Identity

Methodology: **STRIDE** per component (Spoofing, Tampering, Repudiation,
Information disclosure, Denial of service, Elevation of privilege). Findings
map to the [SECURITY.md](../../../SECURITY.md) severity table:

| Severity | SECURITY.md definition |
| --- | --- |
| Critical | Signature forgery, key theft, arbitrary video/content injection at scale |
| High | Amplification bypass, identity takeover without key compromise |
| Medium | DoS on one instance, metadata leaks |
| Low | Hardening, unclear docs |

Scope: the identity layer of both **Option A** (`did:plc` + ActivityPub actors,
WebFinger mapping) and **Option B** (`did:chorus`, PDS, M-of-N social recovery,
key-transparency log), plus the A→B migration bridge (ADR-0002). Mitigations
are tagged `[spec]` (protocol.md / identity.md change) or `[impl]` (service or
client code) and assigned to a phase (P1 / P3 / P4). This is a P0 draft: no
code exists yet, so findings drive the P1 spec freeze rather than patch
planning. All external facts dated as of 2026-10-16.

## Summary table

| ID | Component | STRIDE | Threat | Severity | Mitigation lands |
| --- | --- | --- | --- | --- | --- |
| T-01 | DID resolution | S/T | Resolution & cache poisoning | High | spec + P1 |
| T-02 | DID resolution | S/T | Resolution race / fork divergence | High | spec + P1 |
| T-03 | DID resolution | D/T | PLC directory misbehavior / DoS | Medium | P1 (mirror), P3 (log) |
| T-04 | Key rotation | S/T | Replay of superseded signing keys | High | spec + P1 |
| T-05 | Key rotation | E | Rotation/recovery-key theft | **Critical** | P1 (storage), P3 (log) |
| T-06 | Key rotation | S | Revocation propagation lag | High | P1 partial, P3 |
| T-07 | Key rotation | T | Transparency-log split-view | High | spec + P3 |
| T-08 | M-of-N recovery | E | Notary collusion | High | spec + P3 |
| T-09 | M-of-N recovery | E/S | Sybil notaries | High | spec + P3 |
| T-10 | M-of-N recovery | S/E | Social engineering of notaries | High | spec + P3/P4 |
| T-11 | M-of-N recovery | D | Recovery unavailability / lost quorum | Medium | spec + P3 |
| T-12 | Delegation | E | Scope escape (editor uploads) | High | spec + P1 |
| T-13 | Delegation | S | Delegation revocation lag | Medium | spec + P1/P3 |
| T-14 | WebFinger | S | Instance-hostile identity takeover | High | spec + P1 |
| T-15 | Migration | S/T | Downgrade/fork during did:plc→did:chorus | High | spec + P4 |
| T-16 | Wallet/device | D/E | Device loss; UX-vs-security pressure | Medium | spec + P3/P4 |
| T-17 | Crypto primitive | T | Canonicalization dependency of Ed25519 | **Critical** | spec (P0/P1) |
| T-18 | Crypto primitive | T | Unaudited Ed25519 library rewrite | High | P1 impl |

---

## DID resolution

### T-01 · Resolution & cache poisoning (Spoofing/Tampering)

**Attack.** A compromised or malicious resolver, PDS, relay cache, or CDN
serves a DID document whose `verificationMethod` contains attacker-controlled
keys. Every SignedObject "verified" against that document becomes forged
content attributed to the victim: injection of videos, responses, follows at
scale. Secondary vector: an attacker re-publishes a stale DID state after a
legitimate rotation, resurrecting a key the victim rotated away from.

**Severity.** High (identity takeover without key compromise); escalates to
Critical if the poisoned keys are used to inject content at scale.

**Mitigations.**

- `[spec]` Resolvers MUST validate a resolved DID document against the full
  operation log (for did:plc: fetch the audit log, verify the genesis hash and
  every operation signature) rather than trusting the directory's rendered
  JSON. did:plc already documents this self-audit path; Chorus must make it
  mandatory, not optional. → P1.
- `[impl]` Cache TTLs bounded by the rotation-replay window decision (T-02,
  identity.md open Q1); re-resolve on any signature-verification failure;
  negative caching with short TTL; gossip cross-checks between plural relays
  (protocol.md §4). → P1.
- `[spec]` Resolution results must carry the op-log inclusion proof once the
  key-transparency log exists. → P3.

### T-02 · Resolution race / fork divergence (Spoofing/Tampering)

**Attack.** Two verifiers resolve the same DID at the same moment and see
different states. For did:plc this is not hypothetical: "The PLC server
provides a 72hr window during which a higher authority rotation key can
'rewrite' history, clobbering any operations (or chain of operations) signed
by a lower-authority rotation key" [c1]. An attacker who briefly held a
lower-priority key can push an operation that some nodes accept and others
reject; content then verifies on one relay and not another, splitting trust
and letting the attacker pick whichever acceptance window suits (e.g., a
moderation-bypassing Video that verifies only on the victim's instance).

**Severity.** High.

**Mitigations.**

- `[spec]` Convergence rule: all verifiers prefer the fork with the
  higher-authority rotation key and must eventually see the same state; keys
  younger than the replay window are treated as *unconfirmed* and may not
  sign objects. This requires deciding identity.md open Q1 ("how long are
  superseded keys honored") and protocol.md open Q3 ("rotation replay
  windows") as one policy. → P1 spec freeze.
- `[impl]` Activation delay: objects signed by a key rotated in within the
  last 72h (did:plc) are held/flagged until the rewrite window closes. → P1.

### T-03 · PLC directory misbehavior / DoS (Denial of service/Tampering)

**Attack.** did:plc is centralized: "Operations are signed and submitted to
the central PLC directory server over an un-authenticated HTTP request," and
"Some trust is required in the PLC server. Its attacks are limited to: Denial
of service … Misordering: … the server could choose to serve the 'wrong'
fork" [c2]. A directory that is down, compromised, rate-limiting, or
pressure-targeted stalls resolution for every Chorus user on Option A. In
2026 stewardship moved to the PLC Organization, but the trust model is
unchanged [c5].

**Severity.** Medium (DoS on the identity network); the misordering case is
High and is already covered by T-01/T-02 mitigations (full-log validation).

**Mitigations.**

- `[impl]` Chorus operates a mirror of the PLC export (`/export` JSONL +
  websocket stream) so our resolvers survive plc.directory outages; export
  snapshots archived. → P1.
- `[spec]` Option B (`did:chorus`) replaces the directory with
  PDS-published, log-anchored DID states; no central resolution dependency by
  design (protocol.md §1). → P3.

## Key rotation

### T-04 · Replay of superseded signing keys (Spoofing/Tampering)

**Attack.** After a legitimate rotation, a previously-valid signing key
(stolen before rotation, or its holder gone rogue — e.g., an editor whose
delegation expired) is still honored by verifiers that haven't seen or
enforced the rotation. Attackers replay old keys to forge new objects. The
"rotation replay window" is identity.md open Q1 precisely because too-long
windows maximize this attack and too-short windows break legitimate offline
verification.

**Severity.** High.

**Mitigations.**

- `[spec]` Per-key validity in the DID document/op log with explicit
  supersession semantics: a key is valid only for objects whose `timestamp`
  falls inside its activation window; verification rejects any object signed
  by a key that is not the *current* key at that timestamp. → P1.
- `[impl]` Clock-skew-safe window enforcement; a "grace period" of at most
  one replay window for verifying pre-rotation objects, after which old keys
  are rejected outright. → P1.
- `[spec]` Key-transparency log makes rotation order tamper-evident and
  globally verifiable (protocol.md §1 "Key transparency log for revocation
  propagation"). → P3.

### T-05 · Rotation/recovery-key theft (Elevation of privilege)

**Attack.** The attacker obtains the private material that controls the DID.
In did:plc, "Control over a did:plc identity rests in a set of reconfigurable
rotation keys pairs" [c5] — a stolen higher-authority key lets the attacker
rewrite history within the 72h window [c1], then rotate all keys, permanently
freezing the victim out. In did:chorus, theft of the cold root key is total
takeover; theft of a rotation key is takeover unless M-of-N recovery (T-08)
outvotes it.

**Severity.** **Critical** — SECURITY.md's "key theft" row.

**Mitigations.**

- `[spec]` Priority-ordered rotation keys: the highest-authority key stays
  offline/cold (hardware wallet or paper), never on a device or server
  (identity.md design point: "Key material never leaves the user's device or
  wallet"). → P1.
- `[impl]` Rotation operations are announced (to the user and to the KT log
  in P3+) with a delay and veto window, so a thief cannot silently and
  instantly re-point the identity; alerts mirror SECURITY.md's key-rotation
  practice for maintainers. → P1 (announcement), P3 (log + delay).
- `[spec]` did:chorus recovery outvotes a compromised rotation key via
  M-of-N (T-08). → P3.

### T-06 · Revocation propagation lag (Spoofing)

**Attack.** After a rotation, caches, offline clients, and lagging relays
still hold the pre-rotation DID state (see T-01). During the lag window, the
compromised key continues to verify forged objects on those nodes. This is
the systemic version of T-04: the fix is not faster caches but a tamper-evident
revocation channel.

**Severity.** High.

**Mitigations.**

- `[impl]` Short-TTL negative caching + re-resolve-on-failure (as T-01); in
  Option A, subscribe to the PLC export stream for push-style revocation
  rather than polling. → P1.
- `[spec]` Key-transparency log (Trillian, skill.kt.tras): verifiers require
  a freshness/inclusion proof for the key state before accepting an object,
  so lag is detectable rather than silent. → P3.

### T-07 · Transparency-log operator split-view (Tampering)

**Attack.** The P3 key-transparency log operator serves different log heads
to different clients (split-view/equivocation): the victim's instance is
shown "key rotated," the attacker's target audience is shown "old key
valid." Deployment experience with Key Transparency and its CONIKS lineage
is that the log itself must be externally auditable for this to be caught:
the system "provides a lookup service … and a public, tamper-proof audit log
of all record changes" [c6], inspired by "CONIKS and Certificate
Transparency" [c7] (see the CONIKS paper,
https://eprint.iacr.org/2014/1004.pdf, for the monitoring model). Operationally:
the Google Key Transparency reference frontend is archived — last push
2021-07-05, `archived: true` as of 2026-10-16 [c10] — so Chorus must build
its log layer on Trillian (active, registry-verified) rather than adopt the
KT server.

**Severity.** High.

**Mitigations.**

- `[spec]` Verifiers must check Merkle consistency proofs across queries and
  gossip observed heads with other relays (plural relays, protocol.md §4);
  a divergence raises an alarm and blocks new trust decisions. → P3.
- `[impl]` Independent monitors (a Chorus-run and ideally a third-party
  monitor) audit every log head change; log operator keys are
  multi-party/threshold. → P3.

## M-of-N social recovery (Option B, P3+)

### T-08 · Notary collusion (Elevation of privilege)

**Attack.** M-of-N recovery means the recovery quorum *is* the root key. If M
notaries collude (or their keys are compromised simultaneously), they
recover/rotate the victim's identity to themselves: full takeover, no
attacker key material ever touched the victim's devices.

**Severity.** High (identity takeover without key compromise).

**Mitigations.**

- `[spec]` Quorum design: high threshold (e.g., 4-of-7 for standard, higher
  for high-reach accounts), notary diversity rules (no two notaries from the
  same hosting provider, org, or household), and a **time-locked** recovery
  with a mandatory user-veto window: recovery ops execute only after a delay
  during which the user is alerted on all registered devices. → P3.
- `[spec]` Every notary signature is logged to the key-transparency log, so
  collusion is at least public and appealable. → P3.
- `[impl]` Recovery-rate limiting per DID (identity.md open Q2: recovery UX
  without a central authority). → P3/P4.

### T-09 · Sybil notaries (Elevation of privilege/Spoofing)

**Attack.** The attacker does not corrupt honest notaries; they *create* the
notaries — a cluster of bot or sockpuppet accounts the victim was induced to
designate (or that auto-designation picked up), which then form the quorum.

**Severity.** High (same end state as T-08).

**Mitigations.**

- `[spec]` Notary designation requires mutual, aged, bidirectional
  attestation (a Follow or equivalent signed object from *both* directions
  with a minimum age — the CRDT social graph, protocol.md §3, is the input);
  notaries must themselves have established identities with history. → P3.
- `[impl]` Sybil heuristics at designation time (account age, activity
  diversity, graph-distance clustering) and a cap on notary-set churn per
  period. → P3/P4 (tuned against telemetry).

### T-10 · Social engineering of notaries (Spoofing/Elevation of privilege)

**Attack.** The cheapest attack on M-of-N is the phone call: "I'm Alice, I
lost my phone, please approve the recovery." A single skilled attacker
compromises M notaries without touching any key. This is the attack class
that made real-world key-management UX research famously hard — see the
Key Transparency team's own deployment-experience write-up, "Why Making
Johnny's Key Management Transparent is So Challenging"
(https://freedom-to-tinker.com/2016/03/31/why-making-johnnys-key-management-transparent-is-so-challenging/).

**Severity.** High.

**Mitigations.**

- `[spec]` Recovery protocol requires an out-of-band challenge-response with
  the *user* (a code on a previously-registered channel) in addition to the
  M notary signatures; notaries never approve a bare request. → P3.
- `[impl]` Per-notary cooldowns, revocable notary slots (a notary can remove
  themselves without the quorum), and scripted UX for notaries that
  foregrounds the stakes ("approving this hands control of the account to
  the requester"). → P3/P4.

### T-11 · Recovery unavailability / lost quorum (Denial of service)

**Attack.** Notaries die, drift away, or lose their own keys; the quorum
shrinks below M and the victim's identity becomes unrecoverable — permanent
account loss through no attacker action. This is not hypothetical on did:plc:
a real 2026 case shows a user operating from a replacement handle "because I
lost my rotation keys," and the community's blunt guidance is that losing
both recovery and rotation keys leaves you "indeed hosed" [c9].

**Severity.** Medium (availability), but it generates the UX pressure that
creates T-08/T-10: users with a fragile recovery path choose weak fallbacks
(cloud backups, "the PDS holds a copy"), which silently reintroduces the
central custody Option B exists to remove.

**Mitigations.**

- `[spec]` N > M redundancy (e.g., 7 designated, 4 required), periodic
  notary liveness checks with user-visible warnings, and a process for
  replacing dead notaries *before* the quorum floor is reached. → P3.
- `[spec]` Supplementary offline secret-sharing (Shamir) of the root key as
  a second path, never as the primary UX. → P3.
- `[impl]` Rehearsed recovery: a yearly "test recovery" flow that exercises
  the quorum without executing it. → P4.

## Delegation

### T-12 · Delegation scope escape (Elevation of privilege)

**Attack.** The delegation feature (identity.md interface
`delegate(did, scope, key)`; "editor can upload for a channel") hands a
device key to a human or an automation. A compromised editor device, or a
malicious editor, submits objects the scope does not cover — different object
type (a `Moderation` instead of a `Video`), different channel, or nested
delegation to a fourth party — and verifiers accept them because the
SignedObject schema (protocol.md §2) has no delegation field today.

**Severity.** High (content injection as the channel); Critical if scope
escape becomes injection at scale.

**Mitigations.**

- `[spec]` Delegation must be a first-class signed object
  `{ delegatorDID, delegateKey, scope: {types[], channelIds[]}, expiresAt,
  maxOps? }` chained in the SignedObject (`delegation` field added to
  protocol.md §2); verifiers MUST enforce scope and expiry at verification
  time, not at fetch time. → P1 spec freeze (schema exists before any code
  signs objects).
- `[impl]` Clients refuse to sign out-of-scope payloads (defense in depth);
  relays reject out-of-scope objects on ingest. → P1.

### T-13 · Delegation revocation lag (Spoofing)

**Attack.** identity.md open Q3 ("delegation revocation semantics") — a
fired editor's key keeps verifying until every cache notices. The same lag
problem as T-06, one level down.

**Severity.** Medium (bounded to one channel's content; escalates if the
channel is high-reach).

**Mitigations.**

- `[spec]` Delegations are short-lived by default (≤ 30 days) with explicit
  renewal ops; revocation is itself a signed object, and objects must carry a
  delegation state fresher than the revocation once the KT log exists. → P1
  (short-lived + revocation object), P3 (log-anchored revocation).
- `[impl]` Same re-resolve-on-failure and short-TTL discipline as T-01/T-06.
  → P1.

## WebFinger mapping (Option A)

### T-14 · Instance-hostile takeover of @user@instance (Spoofing)

**Attack.** The handle is what humans see, but the DID is what verifies.
Whoever controls the WebFinger endpoint for `@user@instance` — a hostile or
compromised instance admin, or an attacker who re-registers a dropped
domain — re-points the mapping at an attacker-controlled DID. Followers'
clients fetch the new actor document and silently render the attacker as the
user. The precedent is direct: in 2024 Mastodon disclosed CVE-2024-23832,
rated 9.4, where "Due to insufficient origin validation in all Mastodon,
attackers can impersonate and take over any remote account" [c8] (primary
advisory: https://github.com/mastodon/mastodon/security/advisories/GHSA-3fjr-858r-92rw).
did:plc
encodes the same lesson at the spec level: the directory "does not
cross-validate alsoKnownAs or service entries … This data should *not* be
trusted without bi-directionally verification" [c4].

**Severity.** High — this is SECURITY.md's literal example of "identity
takeover without key compromise."

**Mitigations.**

- `[spec]` The DID is the identity; the handle is display sugar. Mapping
  requires bidirectional binding: WebFinger→DID must be confirmed by the DID
  document's `alsoKnownAs` pointing back at the handle, and the binding is
  re-verified periodically (did:plc's own recommendation [c4]). → P1.
- `[spec]` Actor documents are generated from the DID document and signed,
  so a poisoned mapping is detectable by any client that pins the DID
  (protocol.md §1). → P1.
- `[spec]` The rotation-key hierarchy is the escape hatch: a user whose
  instance turns hostile re-points `alsoKnownAs` to a new instance with keys
  the host never held (protocol.md §1 "migrate instances without host
  cooperation"). → P1.
- `[impl]` Pin handle→DID mappings in client caches; alert loudly on
  mapping change; never silently follow a re-point. → P1.

## Migration did:plc → did:chorus (P3–P4)

### T-15 · Downgrade / fork attack across identity spaces (Spoofing/Tampering)

**Attack.** During the dual-space window both the did:plc log and the
did:chorus state describe "the same" identity, and both verifier populations
coexist. An attacker who held a did:plc rotation key in the past (or who
races the migration op) can: (a) push a divergent did:plc operation during
the 72h rewrite window [c1] so legacy verifiers see a different key set than
did:chorus verifiers — a network-wide version of T-02; (b) submit a
"migration" op from a space the victim has abandoned, squatting the identity
in the new space; or (c) replay an old did:plc signing key against legacy
clients that were never upgraded.

**Severity.** High.

**Mitigations.**

- `[spec]` Migration is a cross-space signed operation: the did:chorus
  genesis op must embed the did:plc op-log head hash, and the final did:plc
  op must reference the did:chorus genesis — a two-way binding no
  single-space key can forge alone. → P3 spec (migration design), P4
  execution.
- `[spec]` Freeze then tombstone: did:plc updates are frozen before
  cutover and the DID is tombstoned after; during the freeze, legacy
  verifiers accept the final state only. → P4.
- `[impl]` Dual-resolution acceptance rule during the window: objects
  accepted only if they verify under the *more restrictive* of the two
  spaces' current keys (AND rule), eliminating the downgrade-to-legacy
  bypass. → P4.
- `[impl]` All keys rotate at migration; no key material crosses spaces, so
  a legacy-space compromise cannot carry over. → P4.
- `[spec]` Identity squatting in did:chorus is prevented by requiring the
  did:plc→did:chorus binding for any migrated DID (no fresh registration may
  claim a migrated identity or its handle). → P4.

## Wallet / device loss

### T-16 · Device loss vs. recovery UX (Denial of service / Elevation of privilege)

**Attack.** The cold root key lives on a device or paper that is lost,
destroyed, or seized. Without M-of-N recovery, the identity is dead — the
real did:plc failure mode documented in the 2026 community thread: a user
rebuilt under a new handle "because I lost my rotation keys," and the
guidance is that losing both keys leaves you "indeed hosed" [c9]. The
security threat is the *response* to this pain: users and PDSes "solve" it
with custodial backups, cloud-stored seeds, or "the instance holds a
recovery copy," each of which reintroduces a key-theft (Critical, T-05) or
host-takeover (High, T-14) path. This is identity.md open Q2: "Recovery UX
without a central authority."

**Severity.** Medium (availability) with a High tail: any UX shortcut that
centralizes key material upgrades this to T-05/T-14.

**Mitigations.**

- `[spec]` M-of-N social recovery is the *only* sanctioned recovery path in
  Option B; the spec explicitly forbids PDS-held recovery keys (no central
  recovery authority — protocol.md §1). → P3.
- `[spec]` Offline secret-sharing of the root key as a supplementary path
  (shared with T-11). → P3.
- `[impl]` Wallet UX: hardware-wallet support, printable backup templates
  with checksums, and a first-run "recovery rehearsal" before the account is
  considered active. → P4.

## Crypto primitive

### T-17 · Canonicalization dependency of Ed25519 (Tampering)

**Attack.** Ed25519 is deterministic and nonce-free — no nonce-reuse
catastrophe class, unlike ECDSA — so the signature primitive itself is not
the weak point. The weak point is that a signature verifies *bytes*, and
`id = hash(content)` binds an identifier to *bytes*. If two different byte
encodings are both considered "the same content" — JSON key order, whitespace,
number encoding, CBOR map ordering — then the same logical content has two
hashes, and the gap between them is a forgery/oracle surface: re-encoded
payloads fail `id` checks, or worse, an implementation accepts a re-encoded
variant whose signature was minted for a different payload. protocol.md open
Q1 ("Canonicalization format for `id` hashing (JCS? CBOR?)") is therefore a
*security* decision, not a serialization preference. The did:plc spec is the
explicit precedent for how seriously this must be taken: signatures and CIDs
are over DAG-CBOR and "the above encoding requirements must be enforced
strictly, with non-canonical encodings … rejected as invalid. Otherwise, it
would be possible for the signature encoding to be modified (thus modifying
the operation's CID) without invalidating the signature" [c3].

**Severity.** **Critical** if ambiguous canonicalization ships — signature
forgery and content-injection at scale are the mapped outcomes; the finding
is Critical-by-design because it is fixed by a spec decision, not by
defensive coding.

**Mitigations.**

- `[spec]` Resolve protocol.md open Q1 before any signing code lands:
  pick ONE canonical form. Recommended: DAG-CBOR (did:plc precedent [c3],
  IPLD ecosystem, deterministic map ordering) or JCS as fallback; forbid
  plain JSON. Publish test vectors covering re-ordering, duplicate keys,
  float vs integer, and non-UTF-8. → P0/P1 spec freeze (protocol.md
  invariant "test vectors required for each"). *(Note: ADR-0007 has since
  decided JCS — see docs/adr/ADR-0007-canonicalization.md; T-17 is thereby
  closed at the format level, with the remaining enforcement burden on
  implementers.)*
- `[impl]` One shared codec across all services and clients;
  byte-exact comparison of `id` before signature verification; reject
  non-canonical encodings on ingest. → P1.

### T-18 · Unaudited Ed25519 library rewrite (Tampering)

**Attack.** The registry entry for the signing library carries the caveat:
"SecEng: v3 rewrite is not yet independently audited (v1 was
cure53-audited 2022-02)" (skills/registry.yaml, skill.crypto.ed25519). A
verification-path bug in the one library every SignedObject and DID document
depends on is a signature-forgery primitive. Supply-chain risk on the
critical path.

**Severity.** High (conditional Critical — the failure mode is forgery).

**Mitigations.**

- `[impl]` Pin `@noble/ed25519 >= 3.2.0` (per registry), and commission an
  independent audit of the v3 rewrite before the P1 security freeze; until
  then, differential-test against RFC 8032 test vectors and a second
  implementation (e.g., libsodium) in CI. → P1.
- `[impl]` Do not mix signers across implementations in production
  (cross-impl divergence is itself a T-17-adjacent hazard); treat Ed25519 as
  the sole signing primitive per protocol.md §1 and registry policy. → P1.

---

## Severity summary

| Severity | Threats |
| --- | --- |
| Critical | T-05 (key theft), T-17 (canonicalization, design-time fix) |
| High | T-01, T-02, T-04, T-06, T-07, T-08, T-09, T-10, T-12, T-14, T-15, T-18 |
| Medium | T-03, T-11, T-13, T-16 |
| Low | — |

## Open items

1. **Canonicalization (T-17)** — was blocking; ADR-0007 (JCS) is proposed.
   Remaining: enforce "no floats / no duplicate keys" at ingest and author
   the test vectors. Owner: ProtoLead + SecEng.
2. **Rotation replay window (T-02/T-04)** — decide identity.md open Q1 and
   protocol.md open Q3 as one policy (proposal: 72h unconfirmed-key delay,
   one-window grace for old signatures).
3. **Recovery design (T-08–T-11)** — notary selection, quorum thresholds,
   time-lock delay, and the anti-social-engineering protocol must be specced
   before any P3 recovery code; identity.md open Q2 (non-technical-user UX)
   is a security requirement, not a polish item.
4. **Delegation schema (T-12)** — add delegation field to protocol.md §2
   SignedObject; define scope/expiry/revocation semantics (identity.md open
   Q3).
5. **Key-transparency build (T-06/T-07)** — build on Trillian, not the
   archived Google KT server [c10]; define monitor/gossip policy for
   split-view detection.
6. **Migration binding (T-15)** — spec the two-way cross-space binding and
   freeze/tombstone procedure in a migration spec or ADR before P4.
7. **PLC mirror (T-03)** — decide whether Chorus operates a did:plc export
   mirror in Option A, and who operates it.
8. **Ed25519 audit (T-18)** — schedule independent audit of @noble/ed25519
   v3; CI differential testing vs RFC 8032 vectors in the meantime.
