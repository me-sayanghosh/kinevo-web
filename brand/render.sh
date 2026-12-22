#!/bin/sh
# Renders an HTML or SVG file to a PNG of an exact size with headless Chrome.
# usage: brand/render.sh <file> <width> <height> <out.png>
set -eu
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
in=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
"$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --default-background-color=00000000 --allow-file-access-from-files --virtual-time-budget=8000 \
  --window-size="$2,$3" --screenshot="$4" "file://$in" >/dev/null 2>&1
test -s "$4"
