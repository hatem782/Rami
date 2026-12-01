/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        felt: {
          DEFAULT: '#1f4d3a',
          dark: '#173a2c',
        },
        cream: '#f3ead7',
      },
    },
  },
  plugins: [],
};
