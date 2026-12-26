/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#F1F7F4',
          100: '#DCECE3',
          200: '#B8D9C7',
          300: '#89BEA3',
          400: '#559D7B',
          500: '#2D6A4F',
          600: '#245841',
          700: '#1B4332',
          800: '#143326',
          900: '#0D2219',
          950: '#08150F',
        },
        cream: {
          50: '#FFFEFC',
          100: '#FAF7F0',
          200: '#F3EDE0',
          300: '#E7DEC9',
          400: '#D4C6A8',
        },
        saffron: {
          400: '#E9C46A',
          500: '#D4A843',
          600: '#B88B2E',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(27, 67, 50, 0.08), 0 2px 6px -1px rgba(27, 67, 50, 0.04)',
        elevated: '0 12px 36px -8px rgba(27, 67, 50, 0.14), 0 4px 12px -2px rgba(27, 67, 50, 0.06)',
        glow: '0 0 24px rgba(45, 106, 79, 0.35)',
      },
      animation: {
        'scan-line': 'scanLine 2.4s ease-in-out infinite',
        'fade-in': 'fadeIn 0.35s ease-out',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-soft': 'pulseSoft 2.5s ease-in-out infinite',
      },
      keyframes: {
        scanLine: {
          '0%, 100%': { top: '6%' },
          '50%': { top: '90%' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.78', transform: 'scale(0.98)' },
        },
      },
    },
  },
  plugins: [],
};
