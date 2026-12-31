# Changelog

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
