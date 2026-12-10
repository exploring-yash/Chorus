#!/usr/bin/env bash
# Chorus CI gate: discoverability.
# Every non-exempt markdown file under docs/ must be referenced from some
# OTHER markdown file in the repo (an index), per the docs rule
# "every doc is linked from at least one index".
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

status=0

while IFS= read -r -d '' f; do
  case "$f" in
    */README.md) continue ;;
    docs/INDEX.md) continue ;;
    docs/agents/*) continue ;;      # agent docs are indexed from docs/agents/README.md by path prefix
    docs/handoffs/*) continue ;;    # process artifacts, indexed as a directory
    docs/issues/*) continue ;;      # issue drafts, indexed as a directory
    docs/tutorials/*) continue ;;   # directory placeholders until content lands
  esac
  base="${f##*/}"
  ref="$(grep -lF "$base" -r docs README.md CONTRIBUTING.md --include='*.md' 2>/dev/null | grep -vx "$f" | head -1)"
  if [ -z "$ref" ]; then
    echo "FAIL $f: not referenced from any index (discoverability)"
    status=1
  fi
done < <(find docs -name '*.md' -print0)

if [ "$status" -eq 0 ]; then
  echo "PASS: discoverability"
fi
exit "$status"
