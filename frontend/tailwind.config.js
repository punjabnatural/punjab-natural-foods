/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B0B0B',
        cream: '#F9F9F9',
        gold: { DEFAULT: '#D4AF37', dark: '#B8932B', light: '#E6C75A', soft: '#F6EDC9' },
        ok: '#10B981',
        bad: '#EF4444',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(11,11,11,.04), 0 8px 24px -8px rgba(11,11,11,.12)',
        lift: '0 2px 4px rgba(11,11,11,.06), 0 18px 40px -12px rgba(11,11,11,.22)',
        gold: '0 8px 24px -8px rgba(212,175,55,.55)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(14px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        'fade-in': { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'slide-in': { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0)' } },
      },
      animation: {
        'fade-up': 'fade-up .7s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .5s ease both',
        'slide-in': 'slide-in .3s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
};
