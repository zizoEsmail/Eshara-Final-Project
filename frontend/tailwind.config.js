/** @type {import('tailwindcss').Config} */

/** Design tokens — single source of truth for HAKEEM's visual language. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          // Palette: #03045E · #0077B6 · #00B4D8 · #90E0EF · #CAF0F8
          // 700 = primary actions, 800/900 = dark surfaces & headings, 100–300 = tints.
          50: '#E9F9FC', 100: '#CAF0F8', 200: '#90E0EF', 300: '#90E0EF',
          400: '#00B4D8', 500: '#00B4D8', 600: '#0077B6', 700: '#0077B6',
          800: '#03045E', 900: '#03045E',
        },
        // Accent (named "teal" so component classes stay unchanged) — same palette.
        teal: {
          50: '#E9F9FC', 100: '#CAF0F8', 200: '#90E0EF', 300: '#90E0EF',
          400: '#00B4D8', 500: '#00B4D8', 600: '#0077B6', 700: '#03045E',
        },
        ink: { DEFAULT: '#03045E', soft: '#2A3A78', muted: '#5E7196' },
        canvas: '#EAF1FA',
        line: '#D3E3F1',
        success: '#1F8F5F', warning: '#C27A0E', danger: '#C23B3B',
      },
      fontFamily: {
        sans: ['Manrope', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
        arabic: ['IBM Plex Sans Arabic', 'Manrope', 'system-ui', 'sans-serif'],
        display: ['"Readex Pro"', 'IBM Plex Sans Arabic', 'Manrope', 'sans-serif'],
      },
      borderRadius: { xl: '0.875rem', '2xl': '1.125rem' },
      boxShadow: {
        // soft "glass" depth: outer soft shadow + inner top highlight
        card: '0 10px 30px -14px rgba(3,4,94,0.18), 0 2px 6px -2px rgba(3,4,94,0.06), inset 0 1px 0 rgba(255,255,255,0.85)',
        pop: '0 18px 40px -16px rgba(3,4,94,0.28), inset 0 1px 0 rgba(255,255,255,0.9)',
        glow: '0 12px 28px -10px rgba(0,119,182,0.65), inset 0 1px 0 rgba(255,255,255,0.35)',
        inset: 'inset 0 2px 5px rgba(3,4,94,0.07), inset 0 -1px 0 rgba(255,255,255,0.9)',
      },
      keyframes: {
        drift: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(0,-14px,0)' } },
        'fade-up': { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': { from: { opacity: '0', transform: 'translateY(-4px) scale(0.97)' }, to: { opacity: '1', transform: 'none' } },
        'drawer-in': { from: { transform: 'translateX(var(--drawer-from, -100%))' }, to: { transform: 'none' } },
        page: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
      },
      transitionTimingFunction: { soft: 'cubic-bezier(0.22, 1, 0.36, 1)', spring: 'cubic-bezier(0.34, 1.45, 0.64, 1)' },
      animation: {
        'fade-up': 'fade-up .55s cubic-bezier(0.22,1,0.36,1) both',
        'fade-in': 'fade-in .25s ease-out both',
        'scale-in': 'scale-in .22s cubic-bezier(0.22,1,0.36,1) both',
        'drawer-in': 'drawer-in .35s cubic-bezier(0.22,1,0.36,1) both',
        page: 'page .45s cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 1.6s linear infinite',
        drift: 'drift 18s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
