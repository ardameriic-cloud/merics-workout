/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"SF Pro Text"',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        obsidian: '#050507',
        surface: '#111115',
        'surface-elevated': '#16161C',
        capsule: '#1C1C24',
        electric: '#0A84FF',
        emerald: '#30D158',
        gold: '#FFD60A',
      },
    },
  },
  plugins: [],
};
