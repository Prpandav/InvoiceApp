/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb', // Electric Action Blue
          700: '#1d4ed8', // Deep Royal Blue
          900: '#1e3a8a',
        },
        surface: {
          canvas: '#F8FAFC', // Slate-50 App Background
          card: '#FFFFFF',   // Pure White Card Surface
          muted: '#F1F5F9',  // Slate-100 Input/Subtle Fill
        },
        ink: {
          primary: '#0F172A',   // Slate-900 High Contrast Text
          secondary: '#475569', // Slate-600 Muted Text
          tertiary: '#94A3B8',  // Slate-400 Placeholder
        },
        success: {
          DEFAULT: '#059669', // Emerald-600 (Paid/Stock In)
          light: '#ECFDF5',   // Emerald-50 Badge Fill
        },
        danger: {
          DEFAULT: '#E11D48', // Rose-600 (Unified with Web)
          light: '#FFF1F2',   // Rose-50 Badge Fill
        },
        warning: {
          DEFAULT: '#D97706', // Amber-600 (Unpaid/Alert)
          light: '#FFFBEB',   // Amber-50 Badge Fill
        },
        hero: {
          DEFAULT: '#0F172A', // Slate-900 Dark Hero
          card: '#1E293B',    // Slate-800 Hero Card
          border: '#334155',  // Slate-700 Hero Border
        },
        whatsapp: {
          DEFAULT: '#25D366',
          dark: '#128C7E',
        },
      },
      borderRadius: {
        'xl': '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
};