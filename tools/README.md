# Repo Tooling

Helper scripts wired into the CI gate set (`.github/workflows/ci.yml`).

| Script | Gate | Notes |
| --- | --- | --- |
| `check-docs-frontmatter.sh` | docs frontmatter | Required fields: id, title, class, status, signature; status vocabulary; id uniqueness; date sanity. Exempts indexes, `docs/agents/`, handoffs (own schema). |
| `check-docs-freshness.sh` | docs freshness | Fails docs whose `updated_at` predates their last git commit by > 7 days, or that carry placeholder dates. |
| `check-discoverability.sh` | discoverability | Every non-exempt doc under `docs/` must be referenced from another markdown file (an index). |
| `check-citations.sh` | citation shape | Every frontmatter citation entry needs a `quote:` line after its `- url:`. |
| `check-license-headers.sh` | license presence | Verifies LICENSE/LICENSE-docs; SPDX Apache-2.0 headers on `services/`/`clients/` `.ts` files once they exist. |
| `check-dco.sh` | DCO sign-off | Range auto-detected in CI; trailer email must match the commit author; merge commits skipped. Pass `origin/main..HEAD` locally. |
| `gh-labels.sh` | (manual) | Idempotent label bootstrap via `gh`. |

## Local use

```bash
bash tools/check-docs-frontmatter.sh
bash tools/check-docs-freshness.sh
bash tools/check-discoverability.sh
bash tools/check-citations.sh
bash tools/check-license-headers.sh
bash tools/check-dco.sh origin/main..HEAD
```

These scripts are intentionally dependency-free (bash + coreutils + git) so
they run anywhere. Improving them is a `good first issue`: better messages,
Windows support (Git Bash), and caching are all welcome.
