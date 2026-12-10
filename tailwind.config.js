/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        personaliza: {
          dark: '#3E2723',
          brown: '#4E342E',
          medium: '#6D4C41',
          soft: '#8D6E63',
          cream: '#F6F3EE',
          sand: '#EFE9E1',
          border: '#E5DDD5',
        },
      },
    },
  },
  plugins: [],
};