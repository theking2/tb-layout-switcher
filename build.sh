#!/usr/bin/env bash
# Package the add-on as an .xpi.
#
#   ./build.sh         self-hosted build (keeps update_url; auto-updates via updates.json)
#   ./build.sh --atn   build for addons.thunderbird.net (update_url removed, ATN handles updates)
set -euo pipefail
cd "$(dirname "$0")"

atn=false
if [[ "${1:-}" == "--atn" ]]; then
  atn=true
fi

version=$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')
files=(manifest.json background.js settings.js options.html options.js README.md)

if $atn; then
  out="dist/auto-layout-switcher-${version}-atn.xpi"
else
  out="dist/auto-layout-switcher-${version}.xpi"
fi

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp "${files[@]}" "$stage/"

if $atn; then
  python3 - "$stage/manifest.json" <<'PY'
import json, sys
path = sys.argv[1]
manifest = json.load(open(path))
manifest["browser_specific_settings"]["gecko"].pop("update_url", None)
json.dump(manifest, open(path, "w"), indent=2)
open(path, "a").write("\n")
PY
fi

mkdir -p dist
rm -f "$out"
(cd "$stage" && zip -q -X "$OLDPWD/$out" "${files[@]}")
echo "Built $out"
