#!/usr/bin/env bash
# Build the self-hosted .xpi for the version in manifest.json and add it to
# updates.json, so installed copies update themselves.
#
# Upload the exact .xpi this script builds: updates.json records its SHA-256,
# and Thunderbird refuses an update whose hash doesn't match.
set -euo pipefail
cd "$(dirname "$0")"

./build.sh

version=$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')
xpi="dist/auto-layout-switcher-${version}.xpi"

python3 - "$version" "$xpi" <<'PY'
import hashlib, json, sys

version, xpi = sys.argv[1], sys.argv[2]
manifest = json.load(open("manifest.json"))
gecko = manifest["browser_specific_settings"]["gecko"]
addon_id = gecko["id"]
repo = "https://github.com/theking2/tb-layout-switcher"

sha256 = hashlib.sha256(open(xpi, "rb").read()).hexdigest()
entry = {
    "version": version,
    "update_link": f"{repo}/releases/download/v{version}/{xpi.split('/')[-1]}",
    "update_hash": f"sha256:{sha256}",
    "update_info_url": f"{repo}/releases/tag/v{version}",
    "applications": {"gecko": {"strict_min_version": gecko["strict_min_version"]}},
}

try:
    data = json.load(open("updates.json"))
except FileNotFoundError:
    data = {"addons": {}}
updates = data["addons"].setdefault(addon_id, {"updates": []})["updates"]
updates[:] = [u for u in updates if u["version"] != version]
updates.append(entry)

with open("updates.json", "w") as f:
    json.dump(data, f, indent=2)
    f.write("\n")
print(f"updates.json: added {version} ({entry['update_hash']})")
PY

cat <<MSG

Next steps:
  1. gh release create v${version} ${xpi} --title v${version} --notes-file <notes>
  2. Commit and push updates.json (and the version bump) to main.
Installed copies pick up the update on their next update check.
MSG
