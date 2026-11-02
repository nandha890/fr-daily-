/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fr: {
          emerald: {
            DEFAULT: '#10B981',
            light: '#34D399',
            dark: '#059669',
            50: '#ECFDF5',
            100: '#D1FAE5',
          },
          blue: {
            DEFAULT: '#2563EB',
            light: '#3B82F6',
            dark: '#1D4ED8',
            50: '#EFF6FF',
            100: '#DBEAFE',
          },
          slate: {
            DEFAULT: '#0F172A',
            subtle: '#64748B',
            border: '#E2E8F0',
            bg: '#F8FAFC',
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        'card-hover': '0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -1px rgba(0, 0, 0, 0.04)',
      }
    },
  },
  plugins: [],
}

