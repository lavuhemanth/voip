/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2f5ff',
          100: '#dfe6ff',
          500: '#3358ff',
          600: '#243fc2'
        }
      }
    }
  },
  plugins: []
};


