import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Cobalt: the structural blue (30%). Kept under the `primary` name so every page picks it up
        primary: {
          50: '#f0f5ff',
          100: '#e0eaff',
          200: '#c4d7ff',
          300: '#9dbdff',
          400: '#6c9cff',
          500: '#3d74ff',
          600: '#2257f0',
          700: '#1a45c9',
          800: '#17379b',
          900: '#142c73',
        },
        // Neutrals carry the navy too, so nothing on the site is plain gray or black
        gray: {
          50: '#f5f8ff',
          100: '#e8effe',
          200: '#d3dff7',
          300: '#b4c4e6',
          400: '#8c9fc9',
          500: '#6a7ca8',
          600: '#4a5b86',
          700: '#334268',
          800: '#1d2b52',
          900: '#101c3f',
          950: '#081029',
        },
        // Amber: the one warm color (10%). `signal` is the fill, `signal-ink` is safe as text
        signal: 'rgb(var(--signal) / <alpha-value>)',
        'signal-ink': 'rgb(var(--signal-ink) / <alpha-value>)',
        midnight: '#081029',
        syntax: 'rgb(var(--syntax) / <alpha-value>)',
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--surface-2) / <alpha-value>)',
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        fg: 'rgb(var(--fg) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
