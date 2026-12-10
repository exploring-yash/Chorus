---
id: reviews.raw-materials-2026-12-09
title: "Primary-Source Bibliography (Rawest Material) — 2026-12-09"
class: review
status: done
signature: unsigned (pending key setup)
---

# Primary-Source Bibliography — 2026-12-09

The rawest sources for every implemented decision. Compiled by a dedicated
research agent (all URLs live-checked 2026-12-09). Three corrections to
existing artifacts are folded in where noted.

## 1. JCS canonicalization (ADR-0007)

- **RFC 8785 (JCS)** — https://www.rfc-editor.org/rfc/rfc8785 — the normative algorithm.
- **RFC 8785 errata** — https://www.rfc-editor.org/errata/rfc8785 — EID 7920 (Technical, `-0` serialization; interacts with ADR-0007's integers-only narrowing), EID 6292 (Editorial). **Correction #1: errata status is now part of the ADR's risk surface.**
- **RFC 7493 (I-JSON)** — https://www.rfc-editor.org/rfc/rfc7493 — the subset RFC 8785 imports.
- **canonicalize (npm 5.1.0)** — https://www.npmjs.com/package/canonicalize — pinned TS implementation.
- **canonicalize test suite** — https://github.com/erdtman/canonicalize/tree/master/test — RFC 8785 vectors.
- **W3C VC-DI EdDSA (`eddsa-jcs-2022`)** — https://www.w3.org/TR/vc-di-eddsa/#eddsa-jcs-2022 — the VC cryptosuite whose Transformation is JCS.
- **FEP-8b32** — https://codeberg.org/fediverse/fep/src/branch/main/fep/8b32/fep-8b32.md — fediverse object-integrity FEP (DRAFT, CC0).
- **Mastodon security docs** — https://docs.joinmastodon.org/spec/security/#fep-8b32 — "much simpler and less resource-intensive".

## 2. CBOR alternative

- **RFC 8949 §4.2** — https://www.rfc-editor.org/rfc/rfc8949#section-4.2 — deterministic CBOR rules.
- **DAG-CBOR (IPLD)** — https://ipld.io/specs/codecs/dag-cbor/spec/ — profile spec (byte-lexical map sort, tag-42 CIDs).
- **atproto Event Stream spec** — https://atproto.com/specs/event-stream — stream mechanics ADR-0009 adopts.
- **subscribeRepos lexicon (raw)** — https://raw.githubusercontent.com/bluesky-social/atproto/main/lexicons/com/atproto/sync/subscribeRepos.json
- **atproto Repository spec** — https://atproto.com/specs/repository — DRISL-CBOR commit signing precedent.

## 3. ActivityPub interop

- **W3C ActivityPub REC** — https://www.w3.org/TR/activitypub/ + **errata** https://www.w3.org/wiki/ActivityPub_errata
- **AP §B Security Considerations** — https://www.w3.org/TR/activitypub/#security-considerations
- **PeerTube AP docs** — https://docs.joinpeertube.org/api/activitypub — the observed interop contract.
- **Mastodon security docs** — https://docs.joinmastodon.org/spec/security/ — RFC 9421 + FEP-8b32 behavior.

## 4. DIDs

- **W3C DID-Core REC** — https://www.w3.org/TR/did-core/ (shortname now /TR/did/)
- **did:plc spec (raw)** — https://raw.githubusercontent.com/did-method-plc/did-method-plc/main/website/spec/v0.1/did-plc.md — source of every tm-identity quote (72h window, trust model, strict encoding, alsoKnownAs).
- **did-method-plc repo** — https://github.com/did-method-plc/did-method-plc — spec + directory server.

## 5. Key transparency

- **CONIKS** — https://eprint.iacr.org/2014/1004
- **Trillian docs** — https://github.com/google/trillian/tree/master/docs
- **google/keytransparency (archived)** — https://github.com/google/keytransparency — archived:true, last push 2021-07-05.

## 6. Cedar policy (ADR-0008)

- **cedar-spec (Lean + DRT)** — https://github.com/cedar-policy/cedar-spec
- **cedar-policy docs.rs** — https://docs.rs/cedar-policy/latest/cedar_policy/
- **@cedar-policy/cedar-wasm** — https://www.npmjs.com/package/@cedar-policy/cedar-wasm (4.15.0)
- **docs.cedarpolicy.com auth semantics** — https://docs.cedarpolicy.com/auth/authorization.html
- **OPA wasm docs (http.send gap)** — https://www.openpolicyagent.org/docs/latest/wasm/
- **Rego reference** — https://www.openpolicyagent.org/docs/latest/policy-language/

## 7. Firehose (ADR-0009)

- **atproto Event Stream spec** + **subscribeRepos lexicon** + **jetstream-legacy README** (URLs above) + **RFC 6455** — https://www.rfc-editor.org/rfc/rfc6455

## 8. Right of reply (response.md)

- **LCEN art. 6 IV (Légifrance)** — https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000801164 (+ implementing decree: https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000428279)
- **Hamburg Press Act §11 (HmbPrG)** — https://www.landesrecht-hamburg.de/bsha/document/jlr-PresseGHApP11
- **EU DSA art. 21 (EUR-Lex)** — https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32022R2065
- **BBC Right of Reply** — https://www.bbc.co.uk/editorialguidelines/guidance/right-of-reply
- **SPJ Code of Ethics** — https://www.spj.org/spj-code-of-ethics/ (revised 2026-10-04; 2014 text archived as PDF). **Correction #2: spj.org/ethicscode.asp 404s.**

## 9. Sortition juries (moderation.md)

- **drand specification** — https://drand.love/docs/specification/
- **Efraimidis & Spirakis** — https://doi.org/10.1016/j.ipl.2005.11.003
- **rand WeightedIndex** — https://docs.rs/rand/latest/rand/distr/weighted/struct.WeightedIndex.html
- **Walker (1977) alias method** — https://dl.acm.org/doi/10.1145/355744.355749
- **OECD "civic lottery"** — https://www.oecd.org/content/dam/oecd/en/publications/reports/2023/12/deliberative-democracy-in-lebanon_3ba7fd30/daf755e2-en.pdf

## 10. Community Notes

- **scoring code** — https://github.com/twitter/communitynotes/tree/main/scoring/src
- **Birdwatch paper (bridging ranking)** — https://arxiv.org/abs/2210.15723 (+ repo PDF)
- **whitepaper** — https://arxiv.org/abs/2209.11072

## 11. Video pipeline / cost

- **FFmpeg legal** — https://ffmpeg.org/legal.html; **configure (GPL list, line ~2017)** — https://raw.githubusercontent.com/FFmpeg/FFmpeg/master/configure
- **libvpx / OpenH264 / SVT-AV1 licenses** — chromium.googlesource.com/webm/libvpx · github.com/cisco/openh264 · gitlab.com/AOMediaCodec/SVT-AV1
- **AWS Price List API endpoints** (as used in costs.md): AmazonEC2, AmazonS3, AmazonCloudFront, AWSDataTransfer, AWSElementalMediaConvert (`pricing.us-east-1.amazonaws.com/offers/v1.0/aws/.../index.json`)
- **Cloudflare R2 / Backblaze B2 / Bunny pricing pages**
- **ISO/IEC 23000-19 (CMAF)** — https://www.iso.org/standard/85623.html — ed. 3 (2024-02-29), Valid, Amd 1:2024 + Amd 2:2026.

## 12. Threat-model precedents

- **Mastodon CVE-2024-23832 advisory** — https://github.com/mastodon/mastodon/security/advisories/GHSA-3fjr-858r-92rw. **Correction #3: the earlier prompt's GHSA-3fjr-hc72-7w96 is not a valid advisory id.**
- **did:plc spec raw file** — single source of the four tm-identity quotes.
