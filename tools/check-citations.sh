#!/usr/bin/env bash
# Chorus CI gate: citation shape.
# For docs with class adr/spec/review/threat-model, every frontmatter
# citation entry ("- url: ...") must carry a "quote:" line immediately
# after it.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

status=0

while IFS= read -r -d '' f; do
  first="$(head -n 1 "$f")"
  [ "$first" = "---" ] || continue
  block="$(awk 'NR==1 { next } /^---$/ { exit } { print }' "$f")"
  cls="$(grep -E '^class:' <<<"$block" | head -1 || true)"
  case "$cls" in
    *adr*|*spec*|*review*|*threat-model*|*generated*) ;;
    *) continue ;;
  esac
  grep -qE '^citations: \[\]' <<<"$block" && continue
  grep -qE '^citations:' <<<"$block" || continue

  prev_url=0
  while IFS= read -r line; do
    if [[ "$line" =~ ^[[:space:]]*-[[:space:]]*url: ]]; then
      prev_url=1
      url_line="$line"
      continue
    fi
    if [ "$prev_url" = "1" ]; then
      if [[ "$line" != *"quote:"* ]]; then
        echo "FAIL $f: citation without quote: ${url_line:0:80}..."
        status=1
      fi
      prev_url=0
    fi
  done <<<"$block"
done < <(find docs -name '*.md' -print0)

if [ "$status" -eq 0 ]; then
  echo "PASS: citations"
fi
exit "$status"
