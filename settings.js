export const ALLOWED_LAYOUTS = new Set(["standard", "wide", "vertical"]);

export const MIN_BREAKPOINT = 200;
export const MAX_BREAKPOINT = 10000;

export const DEFAULT_SETTINGS = Object.freeze({
  breakpoint: 1400,
  layoutWhenNarrow: "wide",
  layoutWhenWide: "vertical",
});

export const SETTINGS_KEYS = Object.keys(DEFAULT_SETTINGS);

export function isValidBreakpoint(value) {
  return Number.isInteger(value)
    && value >= MIN_BREAKPOINT
    && value <= MAX_BREAKPOINT;
}

// Merge stored values over the defaults, dropping anything invalid.
export function normalizeSettings(stored = {}) {
  return {
    breakpoint: isValidBreakpoint(stored.breakpoint)
      ? stored.breakpoint
      : DEFAULT_SETTINGS.breakpoint,
    layoutWhenNarrow: ALLOWED_LAYOUTS.has(stored.layoutWhenNarrow)
      ? stored.layoutWhenNarrow
      : DEFAULT_SETTINGS.layoutWhenNarrow,
    layoutWhenWide: ALLOWED_LAYOUTS.has(stored.layoutWhenWide)
      ? stored.layoutWhenWide
      : DEFAULT_SETTINGS.layoutWhenWide,
  };
}

export async function loadSettings() {
  const stored = await messenger.storage.local.get(SETTINGS_KEYS);
  return normalizeSettings(stored);
}
