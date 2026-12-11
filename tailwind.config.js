/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#08060F',
        midnight: '#170D2B',
        plum: '#24143F',
        violet: '#8B5CF6',
        pink: '#FF3D8B',
        ember: '#FF8A3D',
        volt: '#3D7BFF',
        mist: '#EEEAF7',
        haze: '#A79FBD',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Tight Variable"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { tightest: '-0.055em' },
    },
  },
  plugins: [],
};
