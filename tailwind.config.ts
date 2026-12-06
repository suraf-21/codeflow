import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0B0F14',
        sidebar: '#10161F',
        panel: '#151D28',
        elevated: '#1B2532',
        ink: '#E6EDF3',
        muted: '#8B9AAA',
        line: '#273444',
        accent: '#60A5FA',
        ok: '#34D399',
        warn: '#FBBF24',
        err: '#F87171',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
} satisfies Config;