/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'light-gray': '#F5F2F2',
        'primary-orange': '#FEB05D',
        'primary-blue': '#5A7ACD',
        'dark-gray': '#2B2A2A',
        primary: {
          50: '#FEF7ED',
          100: '#FEEFD5',
          200: '#FDDBA5',
          300: '#FEC878',
          400: '#FEB05D',
          500: '#FD8A24',
          600: '#F16B0E',
          700: '#C8500F',
          800: '#A03E15',
          900: '#813514',
        },
        secondary: {
          50: '#EFF3FF',
          100: '#E0E9FF',
          200: '#C7D7FE',
          300: '#A4BFFC',
          400: '#819CF8',
          500: '#5A7ACD',
          600: '#4C63BE',
          700: '#3E4FA5',
          800: '#344186',
          900: '#2E386B',
        },
        neutral: {
          50: '#FAFAFA',
          100: '#F5F2F2',
          200: '#E5E5E5',
          300: '#D4D4D4',
          400: '#A3A3A3',
          500: '#737373',
          600: '#525252',
          700: '#404040',
          800: '#2B2A2A',
          900: '#171717',
        }
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'arabic': ['Cairo', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
