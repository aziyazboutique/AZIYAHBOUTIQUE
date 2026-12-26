import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F5F0',
        charcoal: '#1C1C1C',
        deepCharcoal: '#292725',
        champagne: '#C6A76B',
        beige: '#E9DFD2',
        muted: '#777777',
        borderWarm: '#E5E0D9',
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: [
          'var(--font-inter)',
          'var(--font-noto-tamil)',
          'var(--font-noto-devanagari)',
          'system-ui',
          'sans-serif',
        ],
      },
      maxWidth: {
        atelier: '1440px',
      },
    },
  },
  plugins: [],
};

export default config;
