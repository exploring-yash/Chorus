# Per-Agent Todo Lists

One file per agent, split from the master ledger
([P0-TODO-LEDGER.md](../P0-TODO-LEDGER.md)) at kickoff (orchestration prompt
§12.5). Each agent owns exactly its file; Conductor owns the master ledger
and keeps them in sync at standups.

Rules:

- Agents pull their next `ready` task from their own file; status changes
  must be mirrored to the master ledger in the same PR.
- "Standby until P1" means no P0 task — the agent activates when its pod's
  first P1 task lands.
- Skill status (`verified`/`unverified`) is tracked in
  `skills/registry.yaml`, not duplicated here.

| Agent | Pod | File |
| --- | --- | --- |
| Conductor | 0 | [conductor.md](conductor.md) |
| Scribe | 0 | [scribe.md](scribe.md) |
| Librarian | 0 | [librarian.md](librarian.md) |
| Verifier | 0 | [verifier.md](verifier.md) |
| ProtoLead | 1 | [proto-lead.md](proto-lead.md) |
| IdentityEng | 1 | [identity-eng.md](identity-eng.md) |
| KeyTransEng | 1 | [keytrans-eng.md](keytrans-eng.md) |
| FedLead | 2 | [fed-lead.md](fed-lead.md) |
| PDSEng | 2 | [pds-eng.md](pds-eng.md) |
| RelayEng | 2 | [relay-eng.md](relay-eng.md) |
| AppViewEng | 2 | [appview-eng.md](appview-eng.md) |
| GraphEng | 2 | [graph-eng.md](graph-eng.md) |
| VideoLead | 3 | [video-lead.md](video-lead.md) |
| TranscodeEng | 3 | [transcode-eng.md](transcode-eng.md) |
| CASEng | 3 | [cas-eng.md](cas-eng.md) |
| DeliveryEng | 3 | [delivery-eng.md](delivery-eng.md) |
| P2PEng | 3 | [p2p-eng.md](p2p-eng.md) |
| RecipLead | 4 | [recip-lead.md](recip-lead.md) |
| ResponseEng | 4 | [response-eng.md](response-eng.md) |
| AmpEng | 4 | [amp-eng.md](amp-eng.md) |
| RecommenderEng | 4 | [recommender-eng.md](recommender-eng.md) |
| ModLead | 5 | [mod-lead.md](mod-lead.md) |
| JuryEng | 5 | [jury-eng.md](jury-eng.md) |
| TrustEng | 5 | [trust-eng.md](trust-eng.md) |
| ClientLead | 6 | [client-lead.md](client-lead.md) |
| WebEng | 6 | [web-eng.md](web-eng.md) |
| MobileEng | 6 | [mobile-eng.md](mobile-eng.md) |
| StudioEng | 6 | [studio-eng.md](studio-eng.md) |
| UXRes | 6 | [uxres.md](uxres.md) |
| SecEng | 7 | [sec-eng.md](sec-eng.md) |
| SREEng | 7 | [sre-eng.md](sre-eng.md) |
| LegalEng | 7 | [legal-eng.md](legal-eng.md) |
| DataEng | 7 | [data-eng.md](data-eng.md) |
