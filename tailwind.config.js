/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cream: '#F6F1E7',
        desk: '#E8DCC8',
        ink: '#3C2415',
        inkSoft: '#6B4E3D',
        fruit: '#C7362F',
        leaf: '#2F6D3A',
        line: '#E4D8C6',
        card: '#FFFBF5',
        highlight: '#E88C7A',
        week: '#A15C2F',
      },
    },
  },
  plugins: [],
};
