// Mirrors tailwind.config.js's color tokens as literal values, for the
// handful of native APIs (LinearGradient colors, BlurView tint, shadowColor)
// that can't consume a Tailwind className and need the actual value.
//
// The app is deliberately dark-only, not OS-appearance-driven -- the
// "futuristic glass" identity (per the design references) doesn't have a
// light-mode counterpart, so `light` is kept only so existing
// `scheme === 'dark' ? dark : light` call sites don't need touching; both
// keys resolve to the same palette.
const darkPalette = {
  background: '#07070c',
  backgroundGradientEnd: '#120f24',
  surface: '#141420',
  text: '#f5f5f7',
  textMuted: '#9a9aa5',
  primary: '#8b7bff',
  accentTo: '#4f8cff',
  danger: '#fb7185',
};

export const themeColors = {
  light: darkPalette,
  dark: darkPalette,
};

// Distinct per-metric accent colors for Widget cards, echoing the
// colorful-widget-grid reference (blue heart rate, orange sleep bars, red
// blood cells, etc.).
export const widgetAccents = {
  blue: '#3b82f6',
  orange: '#f59e0b',
  purple: '#a855f7',
  green: '#22c55e',
  pink: '#ec4899',
  cyan: '#06b6d4',
};
