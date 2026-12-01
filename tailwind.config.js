/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        page: 'var(--color-page)',
        housing: 'var(--color-housing)',
        'housing-edge': 'var(--color-housing-edge)',
        'housing-raised': 'var(--color-housing-raised)',
        'housing-shadow': 'var(--color-housing-shadow)',
        lcd: 'var(--color-lcd)',
        'lcd-ink': 'var(--color-lcd-ink)',
        'lcd-dim': 'var(--color-lcd-dim)',
        'key-cream': 'var(--color-key-cream)',
        'key-cream-shadow': 'var(--color-key-cream-shadow)',
        teal: 'var(--color-teal)',
        'teal-shadow': 'var(--color-teal-shadow)',
        'teal-ink': 'var(--color-teal-ink)',
        'teal-light': 'var(--color-teal-light)',
        gold: 'var(--color-gold)',
        'gold-shadow': 'var(--color-gold-shadow)',
        'gold-bg': 'var(--color-gold-bg)',
        'gold-text': 'var(--color-gold-text)',
        ink: 'var(--color-text)',
        'text-muted': 'var(--color-text-muted)',
        plus: 'var(--color-plus)',
        minus: 'var(--color-minus)',
        led: 'var(--color-led)',
        deed: '#F4F2EC',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        lcd: ['VT323', 'monospace'],
        display: ['Chakra Petch', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
