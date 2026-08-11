/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        olx: {
          DEFAULT: '#002f34',
          dark: '#00191c',
          accent: '#23e5db',
          hover: '#017575',
        },
      },
    },
  },
  plugins: [],
}
