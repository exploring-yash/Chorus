#!/usr/bin/env bash
# Chorus CI gate: docs frontmatter.
# Verifies required YAML frontmatter fields on project documentation, the
# status vocabulary, id uniqueness, and date sanity.
# Exemptions: indexes (README.md files), agent build-system files, and
# generated plan docs use their own (validated) schema.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

REQUIRED_FIELDS=(id title class status signature)
STATUS_VOCAB='draft|proposed|accepted|superseded|deprecated|generated'

files=()
while IFS= read -r -d '' f; do
  case "$f" in
    */README.md) continue ;;
    docs/agents/*) continue ;;
    docs/INDEX.md) continue ;;
  esac
  files+=("$f")
done < <(find docs -name '*.md' -print0)
files+=(GOVERNANCE.md SECURITY.md)

declare -a seen_ids=()
status=0
for f in "${files[@]}"; do
  first_line="$(head -n 1 "$f")"
  if [ "$first_line" != "---" ]; then
    echo "FAIL $f: missing YAML frontmatter (first line must be '---')"
    status=1
    continue
  fi
  block="$(awk 'NR==1 { next } /^---$/ { exit } { print }' "$f")"
  case "$f" in
    docs/handoffs/*)
      # Handoff notes follow the orchestration prompt §13.6 schema.
      for field in task_id from_agent to_agents status; do
        if ! grep -qE "^${field}:" <<<"$block"; then
          echo "FAIL $f: missing handoff field '$field'"
          status=1
        fi
      done
      continue
      ;;
  esac
  for field in "${REQUIRED_FIELDS[@]}"; do
    if ! grep -qE "^${field}:" <<<"$block"; then
      echo "FAIL $f: missing required frontmatter field '$field'"
      status=1
    fi
  done

  # status vocabulary
  st="$(grep -E '^status:' <<<"$block" | head -1 | awk '{print $2}' || true)"
  if [ -n "$st" ] && ! grep -qE "^(${STATUS_VOCAB})$" <<<"$st"; then
    echo "FAIL $f: status '$st' outside {${STATUS_VOCAB//|/, }}"
    status=1
  fi

  # id uniqueness
  id="$(grep -E '^id:' <<<"$block" | head -1 | awk '{print $2}' || true)"
  if [ -n "$id" ]; then
    for seen in "${seen_ids[@]:-}"; do
      if [ "$seen" = "$id" ]; then
        echo "FAIL $f: duplicate doc id '$id'"
        status=1
        break
      fi
    done
    seen_ids+=("$id")
  fi

  # date sanity: updated_at >= created_at (ISO-8601 lexicographic works for UTC Z)
  c="$(grep -E '^created_at:' <<<"$block" | head -1 | awk '{print $2}' || true)"
  u="$(grep -E '^updated_at:' <<<"$block" | head -1 | awk '{print $2}' || true)"
  if [ -n "$c" ] && [ -n "$u" ] && [[ "$u" < "$c" ]]; then
    echo "FAIL $f: updated_at ($u) precedes created_at ($c)"
    status=1
  fi
done

if [ "$status" -eq 0 ]; then
  echo "PASS: frontmatter present on ${#files[@]} checked files"
fi
exit "$status"
