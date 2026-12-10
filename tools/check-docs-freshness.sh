#!/usr/bin/env bash
# Chorus CI gate: docs freshness (v1 heuristic).
# A doc whose frontmatter `updated_at` is older than its last git commit by
# more than GRACE_DAYS fails: the content changed without a date bump.
# Placeholder dates (2025-01-01) fail outright.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

GRACE_DAYS="${GRACE_DAYS:-7}"
status=0

while IFS= read -r -d '' f; do
  case "$f" in
    */README.md) continue ;;
    docs/agents/*) continue ;;
    docs/INDEX.md) continue ;;
  esac
  first="$(head -n 1 "$f")"
  [ "$first" = "---" ] || continue
  updated="$(awk 'NR==1 { next } /^---$/ { exit } /^updated_at:/ { print $2; exit }' "$f")"
  [ -n "$updated" ] || continue
  if [ "$updated" = "2025-01-01T00:00:00Z" ]; then
    echo "FAIL $f: placeholder updated_at ($updated)"
    status=1
    continue
  fi
  ctime="$(git log -1 --format=%ct -- "$f" 2>/dev/null || echo 0)"
  [ -n "$ctime" ] && [ "$ctime" != "0" ] || continue
  # ISO 8601 -> epoch: macOS `date -j`, GNU `date -d` fallback
  uepoch="$(date -j -f '%Y-%m-%dT%H:%M:%SZ' "$updated" '+%s' 2>/dev/null \
    || date -d "$updated" '+%s' 2>/dev/null \
    || echo 0)"
  if [ "$uepoch" = "0" ]; then
    echo "FAIL $f: unparseable updated_at ($updated)"
    status=1
    continue
  fi
  if [ "$((ctime - uepoch))" -gt "$((GRACE_DAYS * 86400))" ]; then
    echo "FAIL $f: updated_at ($updated) is stale vs last commit ($(git log -1 --format=%cI -- "$f"))"
    status=1
  fi
done < <(find docs -name '*.md' -print0)

if [ "$status" -eq 0 ]; then
  echo "PASS: docs freshness"
fi
exit "$status"
