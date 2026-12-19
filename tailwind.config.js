/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0A0F1E',
          card: '#111827',
          card2: '#1A2235',
          border: '#1E2D4A',
        },
        light: {
          bg: '#F0F4FF',
          card: '#FFFFFF',
          card2: '#EEF2FF',
          border: '#D1D9F0',
        },
        accent: {
          green: '#00E676',
          cyan: '#00D4FF',
          gold: '#FFB800',
          red: '#FF3D5A',
          orange: '#FF9800',
          magenta: '#E040FB',
        },
        muted: '#64748B',
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
