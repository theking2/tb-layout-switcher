#!/usr/bin/env bash
# Package the add-on as an .xpi for addons.thunderbird.net or manual install.
set -euo pipefail
cd "$(dirname "$0")"

version=$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')
out="dist/auto-layout-switcher-${version}.xpi"

files=(manifest.json background.js settings.js options.html options.js README.md)

mkdir -p dist
rm -f "$out"
zip -q -X "$out" "${files[@]}"
echo "Built $out"
