#!/usr/bin/env bash
# Copy one example from awesome-tapeout into a new folder, without the rest of the repo.
# Usage: get-example.sh <notify-bot|pointer-status|video-share> [target-dir]
set -euo pipefail

REPO="${AWESOME_TAPEOUT_REPO:-https://github.com/spongemochi/awesome-tapeout.git}"
NAME="${1:-}"
DEST="${2:-$NAME}"

case "$NAME" in
  notify-bot|pointer-status|video-share) ;;
  *) echo "usage: $0 <notify-bot|pointer-status|video-share> [target-dir]" >&2; exit 2 ;;
esac
if [ -e "$DEST" ]; then echo "$DEST already exists; pick another target-dir" >&2; exit 1; fi
command -v git >/dev/null || { echo "git is required" >&2; exit 1; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
git clone --quiet --depth 1 --filter=blob:none --sparse "$REPO" "$TMP/repo"
git -C "$TMP/repo" sparse-checkout set "examples/$NAME"
cp -R "$TMP/repo/examples/$NAME" "$DEST"

echo "Copied $NAME to $DEST"
echo "Next: cd \"$DEST\" && npm install && npm test"
