/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        display: ['Playfair Display', 'serif'],
      },
      colors: {
        brand: { DEFAULT: '#2563eb', dark: '#1a3060', light: '#eff6ff' },
        gold: { DEFAULT: '#e8b931', dark: '#d4a012', light: '#fefce8' },
        admin: { DEFAULT: '#ef4444', dark: '#dc2626' },
      }
    },
  },
  plugins: [],
}
