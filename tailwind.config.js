/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-ui)'],
        display: ['var(--font-display)'],
        wordmark: ['var(--font-wordmark)'],
      },
      letterSpacing: { display: 'var(--tracking-display)' },
      colors: {
        page: 'var(--bg)',
        surface: 'var(--surface)',
        sidebar: 'var(--sidebar)',
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        accent: 'var(--accent)',
        'on-accent': 'var(--button)',
        line: 'var(--line)',
        hover: 'var(--hover)',
      },
      spacing: {
        control: 'var(--control-height)',
        'control-gap': 'var(--control-gap)',
        'control-padding': 'var(--control-padding)',
      },
      borderRadius: {
        control: 'var(--radius-control)',
        panel: 'var(--radius-panel)',
      },
      boxShadow: { panel: 'var(--shadow-panel)' },
    },
  },
  plugins: [],
}
