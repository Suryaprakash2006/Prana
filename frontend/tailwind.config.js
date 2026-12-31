/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        prana: {
          25: '#f8fcfa',
          50: '#f1f9f4',
          100: '#e1f2e7',
          200: '#c3e5cf',
          300: '#92d1aa',
          400: '#55b57e',
          500: '#109963',
          600: '#0a8754',
          700: '#076b42',
          800: '#085536',
          900: '#0f3d2e',
          950: '#09241b',
          mint: '#f3f9f5',
          sage: '#eaf4ee',
          border: '#dce7e0',
          gold: '#f0c95a',
          'gold-soft': '#fef6dc',
          'gold-ink': '#6b4a00'
        },
        ink: {
          DEFAULT: '#16231d',
          muted: '#4b5e55',
          subtle: '#687b72'
        }
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Source Sans 3"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace']
      },
      boxShadow: {
        card: '0 2px 14px -2px rgba(15, 61, 46, 0.05), 0 1px 2px rgba(15, 61, 46, 0.03)',
        'card-hover': '0 10px 28px -6px rgba(15, 61, 46, 0.09), 0 2px 6px rgba(15, 61, 46, 0.04)',
        elevated: '0 12px 36px -8px rgba(15, 61, 46, 0.12), 0 4px 12px -4px rgba(15, 61, 46, 0.06)'
      }
    }
  },
  plugins: []
};
