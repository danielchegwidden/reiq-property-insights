/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        reiq: {
          red: '#C8102E',
          navy: '#1A2344',
          'navy-light': '#2A3A6A',
          'red-light': '#E8304E',
          'red-dark': '#A00C22',
          gray: '#F5F5F5',
          'gray-dark': '#E0E0E0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
