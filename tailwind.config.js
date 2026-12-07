/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', 'ui-rounded', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        cream: '#FFF8F1',
        offwhite: '#FFFDFB',
        blush: { 50: '#FFF1F2', 100: '#FCE4E6', 200: '#F8CFD4', 300: '#F3B5BE' },
        peach: { 100: '#FFE8D8', 200: '#FFD9C0', 300: '#FFC6A5' },
        framboise: { DEFAULT: '#C2255C', dark: '#A31D4C' },
        terracotta: { DEFAULT: '#C8664A', dark: '#A9523A' },
        ink: { DEFAULT: '#4A3036', soft: '#8C6F76' },
        sage: '#7FB59A',
      },
      boxShadow: {
        soft: '0 8px 24px -8px rgba(194, 37, 92, 0.18)',
        card: '0 2px 12px -2px rgba(74, 48, 54, 0.10)',
      },
    },
  },
  plugins: [],
};
