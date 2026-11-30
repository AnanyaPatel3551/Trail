/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#121417',
        surface: '#1C1F24',
        border: '#2A2E35',
        text: '#F2EFE9',
        muted: '#9A9FA8',
        brand: '#FF5F1F',
        event: {
          waiting: '#F5B700',
          penalty: '#FF4D4D',
          customer: '#4DA3FF',
          accident: '#C77DFF',
          payment: '#3DDC97',
        },
      },
      fontFamily: {
        sans: ['"Anek Latin"', '"Anek Devanagari"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        recorder: '14px',
      },
      minHeight: {
        tap: '56px',
      },
      minWidth: {
        tap: '56px',
      },
    },
  },
  plugins: [],
};
