/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          DEFAULT: '#14213D',
          dark: '#0E172B',
          light: '#1E2F54',
        },
        brand: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          light: '#EFF6FF',
        },
        canvas: '#F8FAFC',
        ink: '#1E293B',
        muted: '#64748B',
        success: '#16A34A',
        danger: '#DC2626',
      },
    },
  },
  plugins: [],
};
