/** @type {import('tailwindcss').Config} */
export default {
  content: ['./resources/views/**/*.blade.php', './resources/js/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(16px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        'pop-in': { '0%': { opacity: 0, transform: 'translateY(16px) scale(.95)' }, '100%': { opacity: 1, transform: 'translateY(0) scale(1)' } },
        'pop-out': { '0%': { opacity: 1, transform: 'translateY(0) scale(1)' }, '100%': { opacity: 0, transform: 'translateY(16px) scale(.92)' } },
        'fade-in': { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        glow: { '0%,100%': { opacity: .55 }, '50%': { opacity: .9 } },
        bar: { '0%': { width: '0%' } },
      },
      animation: {
        'fade-up': 'fade-up .6s ease-out both',
        'pop-in': 'pop-in .3s cubic-bezier(.2,.8,.2,1) both',
        'pop-out': 'pop-out .22s ease-in both',
        'fade-in': 'fade-in .2s ease-out both',
        float: 'float 6s ease-in-out infinite',
        glow: 'glow 6s ease-in-out infinite',
        bar: 'bar 1.2s ease-out both',
      },
    },
  },
  plugins: [],
}
