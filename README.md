# Thunderbird Auto Layout Switcher

Automatically switches the Thunderbird mail layout between:

- `wide` when the focused main window is narrower than the breakpoint
- `vertical` when the focused main window is at or above the breakpoint

## Current behavior

- Breakpoint: `1400px` (default, configurable)
- Poll interval: `30s` (via alarms)
- Trigger sources:
  - startup
  - window created
  - focus changed
  - periodic width check

## Install

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for installing on a workstation and
rolling out to many workstations with enterprise policies.

## Load for local testing

1. Open Thunderbird.
2. Go to **Tools → Developer Tools → Debug Add-ons**.
3. Click **Load Temporary Add-on…**.
4. Pick `manifest.json` from this folder.

Then resize Thunderbird and the layout should switch automatically.

## Settings

Open **Tools → Auto Layout Switcher: Settings…** (or the add-on's options in the
Add-ons Manager) to change:

- the breakpoint width in pixels (default `1400`, allowed `200`–`10000`)
- the layout used below the breakpoint (default `wide`)
- the layout used at or above the breakpoint (default `vertical`)

Changes are stored in `storage.local` and applied immediately.

The poll interval is still set in code via `CHECK_PERIOD_MINUTES` in
`background.js`.


## Build

- `./build.sh` creates `dist/auto-layout-switcher-<version>.xpi` for
  self-hosted installs. Its manifest keeps `update_url`, so installed copies
  update themselves from [`updates.json`](updates.json).
- `./build.sh --atn` creates `dist/auto-layout-switcher-<version>-atn.xpi`
  without `update_url`, for uploading to
  [addons.thunderbird.net](https://addons.thunderbird.net), which handles
  updates itself and does not accept add-ons that set their own.

## Release

1. Bump `version` in `manifest.json` and add a `CHANGELOG.md` entry.
2. Run `./release.sh`. It builds the `.xpi` and adds the version, download
   link and SHA-256 hash to `updates.json`.
3. Create the GitHub release with that exact file:
   `gh release create v<version> dist/auto-layout-switcher-<version>.xpi`.
   Rebuilding changes the hash, so upload the file `release.sh` built.
4. Commit and push `updates.json` to `main`. Installed copies update on their
   next check.

Publishing the GitHub release also starts the
[`atn-publish`](.github/workflows/atn-publish.yml) workflow. It builds
`./build.sh --atn`, checks that the tag matches the manifest version, and
uploads the package to addons.thunderbird.net as a new listed version, using
[`atn-upload.py`](atn-upload.py). ATN then reviews it before it goes live. You
can also run the workflow by hand from the Actions tab.

The workflow needs two repository secrets, created from the
[ATN API key page](https://addons.thunderbird.net/developers/addon/api/key/):
`ATN_API_KEY` (the JWT issuer) and `ATN_API_SECRET`. To upload from a shell
instead:
`ATN_API_KEY=… ATN_API_SECRET=… ./atn-upload.py dist/auto-layout-switcher-<version>-atn.xpi`.

See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Repo

You can find the repo on [github](https://github.com/theking2/tb-layout-switcher)