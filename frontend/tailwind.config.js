/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        page: 'var(--color-page)',
        'secondary-bg': 'var(--color-secondary-bg)',
        surface: 'var(--color-surface)',
        'surface-elevated': 'var(--color-surface-elevated)',
        'vera-primary': 'var(--color-primary-text)',
        'vera-secondary': 'var(--color-secondary-text)',
        'vera-muted': 'var(--color-muted-text)',
        'vera-accent': 'var(--color-primary-accent)',
        'vera-accent-hover': 'var(--color-accent-hover)',
        'vera-accent-secondary': 'var(--color-secondary-accent)',
        'vera-accent-soft': 'var(--color-soft-accent)',
        'vera-border': 'var(--color-border)',
        'vera-border-subtle': 'var(--color-subtle-border)',
        'vera-success': 'var(--color-success)',
        'vera-success-bg': 'var(--color-success-bg)',
        'vera-warning': 'var(--color-warning)',
        'vera-warning-bg': 'var(--color-warning-bg)',
        'vera-danger': 'var(--color-danger)',
        'vera-danger-bg': 'var(--color-danger-bg)',
        'vera-info': 'var(--color-info)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'vera-sm': '0 1px 3px rgba(23, 33, 61, 0.04)',
        'vera-md': '0 4px 12px rgba(23, 33, 61, 0.06)',
        'vera-lg': '0 10px 28px rgba(123, 97, 255, 0.08)',
        'vera-glow': '0 0 30px rgba(123, 97, 255, 0.25)',
      }
    },
  },
  plugins: [],
}
