# Changelog

## 0.2.1

### Added
- Automatic updates for copies installed from a GitHub `.xpi`: the manifest
  now sets `update_url`, pointing to `updates.json` in this repository.
  Install 0.2.1 once by hand; later versions arrive without user interaction.
- `release.sh` builds the `.xpi` and records it in `updates.json`.
- `build.sh --atn` builds a package without `update_url` for
  addons.thunderbird.net.

## 0.2.0

### Added
- Settings page to configure the layout switch:
  - breakpoint width in pixels (default `1400`, allowed `200`–`10000`)
  - layout used below the breakpoint (default `wide`)
  - layout used at or above the breakpoint (default `vertical`)
- **Tools → Auto Layout Switcher: Settings…** menu entry to open the settings.
- Settings take effect immediately, no restart needed.

### Changed
- Breakpoint and layouts are no longer hardcoded in `background.js`.

## 0.1.0

- Initial release: switches between `wide` and `vertical` layout at a fixed
  1400px window width, with an on/off toggle in the Tools menu.
