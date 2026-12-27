/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        rep: {
          bg: '#050706',
          glow: '#101A10',
          cardStart: '#0E1410',
          cardEnd: '#151F16',
          lime: '#B7FF00',
          text: '#F4F7F2',
          muted: '#A4AEA5',
          btnText: '#101800',
        },
      },
      fontFamily: {
        sans: ['Gilroy', 'Manrope', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '18px',
        btn: '14px',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 24px rgba(183, 255, 0, 0.14)' },
          '50%': { boxShadow: '0 0 36px rgba(183, 255, 0, 0.28)' },
        },
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.35s ease-out both',
        'pulse-glow': 'pulseGlow 3s ease-in-out infinite',
        'pop-in': 'popIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
}
