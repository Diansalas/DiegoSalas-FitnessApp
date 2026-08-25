/** @type {import('tailwindcss').Config} */
// The app is deliberately dark-only (not OS-appearance-driven) -- the base
// token values below ARE the dark palette, so plain classes like
// `bg-background` already render dark; the `-dark` suffixed duplicates are
// kept only so any remaining `dark:` variant classes are harmless no-ops
// rather than needing to be hunted down and removed.
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#07070c',
        'background-dark': '#07070c',
        surface: '#141420',
        'surface-dark': '#141420',
        'glass-tint': 'rgba(255,255,255,0.06)',
        'glass-tint-dark': 'rgba(255,255,255,0.06)',
        'glass-border': 'rgba(255,255,255,0.14)',
        'glass-border-dark': 'rgba(255,255,255,0.14)',
        border: 'rgba(255,255,255,0.14)',
        'border-dark': 'rgba(255,255,255,0.14)',
        text: '#f5f5f7',
        'text-dark': '#f5f5f7',
        'text-muted': '#9a9aa5',
        'text-muted-dark': '#9a9aa5',
        primary: '#8b7bff',
        'primary-dark': '#8b7bff',
        'primary-foreground': '#ffffff',
        'accent-to': '#4f8cff',
        'accent-to-dark': '#4f8cff',
        danger: '#fb7185',
        'danger-dark': '#fb7185',
        success: '#4ade80',
        'success-dark': '#4ade80',
        warning: '#fbbf24',
        'warning-dark': '#fbbf24',
        info: '#38bdf8',
        'info-dark': '#38bdf8',
      },
    },
  },
  plugins: [],
};
