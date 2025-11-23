/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7ff',
          100: '#d8eaff',
          500: '#2f6fed',
          600: '#1f4fb1'
        }
      }
    }
  },
  plugins: []
};

