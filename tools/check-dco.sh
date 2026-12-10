#!/usr/bin/env bash
# Chorus CI gate: DCO sign-off.
# Every non-merge commit in the checked range must carry a Signed-off-by
# trailer whose email matches the commit author's email.
# Works in GitHub Actions (PR or push); local runs pass a range explicitly,
# e.g.: bash tools/check-dco.sh origin/main..HEAD
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

RANGE="${1:-}"

if [ -z "$RANGE" ]; then
  if [ -n "${GITHUB_BASE_REF:-}" ]; then
    RANGE="origin/${GITHUB_BASE_REF}..HEAD"
  elif [ -n "${GITHUB_EVENT_BEFORE:-}" ] && git cat-file -e "${GITHUB_EVENT_BEFORE}^{commit}" 2>/dev/null; then
    RANGE="${GITHUB_EVENT_BEFORE}..HEAD"
  else
    echo "SKIP: cannot determine commit range (bootstrap or local single-commit repo)"
    exit 0
  fi
fi

status=0
commits="$(git rev-list --no-merges "$RANGE" 2>/dev/null || true)"
if [ -z "$commits" ]; then
  echo "PASS: no non-merge commits in range $RANGE"
  exit 0
fi

while IFS= read -r commit; do
  author_email="$(git log -1 --format=%ae "$commit")"
  trailer="$(git log -1 --format=%B "$commit" | grep -i '^Signed-off-by:' | tail -1)"
  if [ -z "$trailer" ]; then
    echo "FAIL $commit: missing Signed-off-by trailer"
    status=1
    continue
  fi
  # extract <email> from the trailer and compare with the author email
  trailer_email="$(sed -E 's/^Signed-off-by:.*<([^>]+)>$/\1/' <<<"$trailer")"
  if [ "$trailer_email" != "$author_email" ]; then
    echo "FAIL $commit: Signed-off-by email ($trailer_email) != author email ($author_email)"
    status=1
  fi
done <<<"$commits"

if [ "$status" -eq 0 ]; then
  echo "PASS: all commits in range carry matching DCO sign-off"
fi
exit "$status"
