/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#7C3AED',
        accent: '#C4B5FD',
        background: '#F6F5FC',
        text: '#1E1E2D',
        success: '#10B981',
        danger: '#EF4444',
        secondary: '#8B5CF6',
        lavender: {
          50: '#F6F5FC',
          100: '#E9E7F7',
          200: '#D6D2F0',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#7C3AED',
          600: '#6D28D9',
          700: '#5B21B6',
        }
      }
    },
  },
  plugins: [],
}
