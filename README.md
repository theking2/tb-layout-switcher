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

Run `./build.sh` to create `dist/auto-layout-switcher-<version>.xpi`, ready to
upload to [addons.thunderbird.net](https://addons.thunderbird.net) or install
via **Add-ons Manager → Install Add-on From File…**.

See [CHANGELOG.md](CHANGELOG.md) for release notes.

## Repo

You can find the repo on [github](https://github.com/theking2/tb-layout-switcher)