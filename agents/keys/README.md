# Agent Public Keys

One `.pub` file per agent (Ed25519), plus a `humans/` subdirectory for human
maintainer keys once provisioned.

**Rules**

- Private keys (`*.key`, `*.pem`) are gitignored and must never be committed.
- Each key registration is a PR reviewed by SecEng and the Verifier.
- Key rotation = phase gate event, recorded as an ADR.
- `git verify-commit` must succeed for every agent commit (CI `sign check`).

Currently empty: keys are provisioned at the first agent kickoff
(orchestration prompt §12).

## Provisioning procedure (per agent)

1. Generate the keypair on the agent's machine — **never on a shared box**:

   ```bash
   umask 077
   ssh-keygen -t ed25519 -f "agent-<name>.key" -C "<agent-name>@agents.chorus.dev" -N ""
   ssh-keygen -y -f "agent-<name>.key" > "agent-<name>.pub"
   ```

   (Ed25519 SSH keys are the same key type Chorus uses for signing; the
   private file stays out of the repo. If the agent signs via libsodium or
   noble-ed25519 instead, keep the raw seed offline and publish only the
   public key.)

2. Commit **only** the `.pub` file to `agents/keys/<agent-name>.pub`.
3. Open a PR titled `security(agents): register <agent-name> signing key`.
   Required approvals: SecEng + Verifier (CODEOWNERS enforces the path).
4. Configure git signing for that agent:

   ```bash
   git config user.signingkey <path-to-private-key>
   git config commit.gpgsign true
   ```

   For agents without OpenSSH/GPG bridges, use a GPG-compatible wrapper as
   described in orchestration prompt §14.4; `git verify-commit` must pass.

5. Record the registration in the PR body: key fingerprint, intended
   lifetime (phase gate), and recovery contact.

## Rotation

- Rotate per phase gate or on any suspected compromise (ADR required):
  generate a new keypair, commit the new `.pub`, deprecate the old one in the
  same PR, and have the ADR record the transition window during which both
  keys verify.

## Humans

Human maintainers follow the same procedure with keys under
`agents/keys/humans/`. Maintainer keys are additionally listed in
`MAINTAINERS.md`.
