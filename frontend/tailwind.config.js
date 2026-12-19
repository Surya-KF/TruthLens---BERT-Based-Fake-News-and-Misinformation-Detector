/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        pro: {
          bg:      'rgb(var(--color-bg) / <alpha-value>)',
          surface: 'rgb(var(--color-surface) / <alpha-value>)',
          card:    'rgb(var(--color-card) / <alpha-value>)',
          text:    'rgb(var(--color-text) / <alpha-value>)',
          sub:     'rgb(var(--color-sub) / <alpha-value>)',
          blue:    'rgb(var(--color-accent1) / <alpha-value>)',
          border:  'rgb(var(--color-border-rgb) / 0.11)',
        },
        tech: {
          cyan:    'rgb(var(--color-accent2) / <alpha-value>)',
          violet:  'rgb(var(--color-accent3) / <alpha-value>)',
          amber:   'rgb(var(--color-accent3) / <alpha-value>)',
          lime:    'rgb(var(--color-success) / <alpha-value>)',
          rose:    'rgb(var(--color-error) / <alpha-value>)',
        }
      },
      borderRadius: {
        '3xl': '1.25rem',
        '4xl': '1.75rem',
      },
    },
  },
  plugins: [],
};
