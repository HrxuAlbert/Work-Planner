/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/renderer/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          0: '#FAFAFA',
          1: '#F5F5F5',
          2: '#EEEEEE',
          3: '#E0E0E0',
        },
        accent: {
          DEFAULT: '#4A6FA5',
          light: '#6B8FC5',
          dark: '#3A5A8A',
        },
        danger: '#C0392B',
        warning: '#E67E22',
        success: '#27AE60',
        muted: '#95A5A6',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['SF Mono', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
