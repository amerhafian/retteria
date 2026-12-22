/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cream: '#0C100E',
        desk: '#070908',
        ink: '#F4F1E6',
        inkSoft: '#9AA394',
        fruit: '#FF4F3A',
        leaf: '#C6F24A',
        line: '#243028',
        card: '#161C18',
        highlight: '#FF8A72',
        week: '#FFB020',
      },
      fontFamily: {
        display: ['Fraunces_700Bold'],
        sans: ['Outfit_400Regular'],
      },
    },
  },
  plugins: [],
};
