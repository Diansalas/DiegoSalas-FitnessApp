// Mirrors tailwind.config.js's color tokens as literal values, for the
// handful of native APIs (LinearGradient colors, BlurView tint, shadowColor)
// that can't consume a Tailwind className and need the actual value.
// Distinct per-metric accent colors for Widget cards, echoing the
// colorful-widget-grid reference (blue heart rate, orange sleep bars, red
// blood cells, etc.) -- picked to read clearly in both light and dark mode.
export const widgetAccents = {
  blue: '#3b82f6',
  orange: '#f59e0b',
  purple: '#a855f7',
  green: '#22c55e',
  pink: '#ec4899',
  cyan: '#06b6d4',
};

export const themeColors = {
  light: {
    background: '#f3f4fa',
    backgroundGradientEnd: '#e9e7fb',
    surface: '#ffffff',
    text: '#15151a',
    textMuted: '#6b6b76',
    primary: '#5b47e0',
    accentTo: '#3b6bea',
    danger: '#dc2626',
  },
  dark: {
    background: '#07070c',
    backgroundGradientEnd: '#120f24',
    surface: '#141420',
    text: '#f5f5f7',
    textMuted: '#9a9aa5',
    primary: '#8b7bff',
    accentTo: '#4f8cff',
    danger: '#fb7185',
  },
};
