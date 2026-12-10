#!/usr/bin/env bash
# Update cauygibson.com from GitHub.
#
#   .deploy/deploy.sh
#
# Run it from the live folder (/var/www/cauygibson). The site is plain files
# served by nginx, so there is nothing to build or restart. If the home page
# stops loading after the update, the previous version is put back.
# (This script sits in a dot-folder so nginx never serves it.)
set -euo pipefail

REPO=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
SITE_HOST=${SITE_HOST:-cauygibson.com}
HEALTH_URL=${HEALTH_URL:-http://127.0.0.1/}

say()  { printf '\n== %s\n' "$*"; }
fail() { printf '\nERROR: %b\n' "$*" >&2; exit 1; }

cd "$REPO"
[[ $(git rev-parse --abbrev-ref HEAD) == main ]] || fail "this checkout is not on the main branch"
if ! git diff --quiet || ! git diff --cached --quiet; then
  fail "files here differ from GitHub; save or discard them first:\n$(git status --short | grep -v '^??')"
fi

PREV=$(git rev-parse HEAD)
say "Checking GitHub for updates"
git fetch -q origin main
NEW=$(git rev-parse origin/main)
if [[ $PREV == "$NEW" ]]; then
  echo "Already up to date: $(git log -1 --format='%h %s')"
  exit 0
fi
git log --oneline "$PREV..$NEW"
git merge -q --ff-only "$NEW"

code=$(curl -s -o /dev/null -m 5 -w '%{http_code}' -H "Host: $SITE_HOST" "$HEALTH_URL" || true)
if [[ $code == 2* || $code == 3* ]]; then
  say "Deployed $(git log -1 --format='%h %s')"
  exit 0
fi

git reset -q --hard "$PREV"
fail "the home page returned '$code' after updating, so ${PREV:0:7} was put back. Check nginx: sudo nginx -t"
