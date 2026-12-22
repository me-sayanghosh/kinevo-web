#!/bin/sh
# Draws the link-preview images into assets/share/: home, download, each feature and each paper page.
# usage: brand/share.sh [name ...]   (no names: all of them)
# Serves the site on 127.0.0.1 for the length of the run, renders brand/share.html with headless
# Chrome at 1200 by 630, and stops the server again.
set -eu
cd "$(dirname "$0")/.."
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
port=4187
python3 -m http.server "$port" --bind 127.0.0.1 >/dev/null 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT
sleep 1
names=${*:-"home download $(node -e "import('./src/share.js').then(m=>console.log([...Object.keys(m.SHARE.zones),...Object.keys(m.SHARE.pages)].join(' ')))")"}
mkdir -p assets/share
for n in $names; do
  out="assets/share/$n.png"
  "$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=10000 --window-size=1200,630 --screenshot="$out" \
    "http://127.0.0.1:$port/brand/share.html#$n" >/dev/null 2>&1
  test -s "$out"
  echo "$out"
done
# The pages' preview tags carry each picture's fingerprint: write them again for the new pictures.
node tools/share-pages.mjs
