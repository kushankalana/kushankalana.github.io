/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: '#0b0c10',
          900: '#12141a',
          850: '#171a22',
          800: '#1e222d',
          700: '#282d3b',
          600: '#373e52',
        },
        gold: {
          300: '#f5dc93',
          400: '#e8c468',
          500: '#d4a644',
          600: '#b5872a',
          700: '#8f661d',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans Sinhala"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Noto Serif Sinhala"', '"Cinzel"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        gold: '0 0 25px rgba(212, 166, 68, 0.18)',
        board: '0 24px 60px rgba(0, 0, 0, 0.65)',
      },
    },
  },
  plugins: [],
};
