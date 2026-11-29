/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          850: '#151e2e',
          925: '#0b1120',
        },
        monopoly: {
          slate: '#0f172a',
          board: '#151e2e',
          card: '#1e293b',
          teal: '#0d9488',
          'teal-light': '#14b8a6',
          'teal-dark': '#0f766e',
          gold: '#eab308',
          'gold-light': '#facc15',
          'gold-dark': '#ca8a04',
          brown: '#8B5A44',
          lightblue: '#9FD3EA',
          pink: '#C2378F',
          orange: '#F08A24',
          red: '#D7262E',
          yellow: '#F5D10F',
          green: '#1E9A4B',
          darkblue: '#1F5FA8',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        lcd: ['Orbitron', 'Chakra Petch', 'monospace'],
        display: ['Chakra Petch', 'Orbitron', 'sans-serif'],
      },
      boxShadow: {
        'lcd': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.6), 0 0 10px rgba(13, 148, 136, 0.2)',
        'lcd-active': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.8), 0 0 15px rgba(20, 184, 166, 0.4)',
        'gold-glow': '0 0 15px rgba(234, 179, 8, 0.4)',
      }
    },
  },
  plugins: [],
}
