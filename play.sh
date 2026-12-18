#!/usr/bin/env bash
set -e
cd -- "$(dirname -- "$0")"
url="$(python3 -c 'from pathlib import Path; print(Path("MUDLOCK-63.html").resolve().as_uri())')"
for browser in google-chrome-stable google-chrome chromium chromium-browser; do
    if command -v "$browser" >/dev/null 2>&1; then
        exec "$browser" --app="$url" --window-size=1360,820 --class=Mudlock63
    fi
done
exec xdg-open "$url"
