/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#ffffff',
        'background-dark': '#0b0b0d',
        surface: '#f4f4f5',
        'surface-dark': '#1c1c1f',
        border: '#e4e4e7',
        'border-dark': '#2e2e33',
        text: '#18181b',
        'text-dark': '#f4f4f5',
        'text-muted': '#71717a',
        'text-muted-dark': '#a1a1aa',
        primary: '#2563eb',
        'primary-dark': '#3b82f6',
        'primary-foreground': '#ffffff',
        danger: '#dc2626',
        'danger-dark': '#f87171',
        success: '#16a34a',
        'success-dark': '#4ade80',
        warning: '#d97706',
        'warning-dark': '#fbbf24',
        info: '#0284c7',
        'info-dark': '#38bdf8',
      },
    },
  },
  plugins: [],
};
