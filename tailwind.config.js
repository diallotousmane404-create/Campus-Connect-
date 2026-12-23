/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Couleur principale vert/bleu : modifiez-la ici.
        marque: {
          50: '#effcf9', 100: '#d7f5ee', 200: '#afe9de', 300: '#76d6c9', 400: '#3bbcb0',
          500: '#1aa096', 600: '#0d8078', 700: '#106762', 800: '#11524f', 900: '#124441',
        },
      },
      keyframes: { apparition: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } } },
      animation: { apparition: 'apparition .25s ease-out both' },
    },
  },
  plugins: [],
};
