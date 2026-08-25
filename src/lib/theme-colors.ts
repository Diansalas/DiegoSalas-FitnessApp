// Mirrors tailwind.config.js's color tokens as literal values, for the
// handful of native APIs (LinearGradient colors, BlurView tint, shadowColor)
// that can't consume a Tailwind className and need the actual value.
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
