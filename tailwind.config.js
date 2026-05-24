/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:  ['Inter', 'system-ui', 'sans-serif'],
        mono:  ["'IBM Plex Mono'", 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          DEFAULT: '#3B82F6',
          hover: '#2563EB',
          muted: '#0A1628',
        },
        e: {
          bg:        '#0A0F1E',
          card:      '#111827',
          card2:     '#1F2937',
          border:    '#1F2937',
          border2:   '#374151',
          text:      '#F9FAFB',
          muted:     '#9CA3AF',
          subtle:    '#6B7280',
          dim:       '#4B5563',
        },
        primary: {
          50:  '#F0F4FA',
          100: '#DCE6F5',
          200: '#B8CCE9',
          300: '#8AADD8',
          400: '#5B8EC5',
          500: '#3A71B2',
          600: '#2A5A9A',
          700: '#1E4680',
          800: '#132D5E',
          900: '#0D1F42',
          950: '#0A1628',
        },
      },
      borderRadius: {
        none:    '0px',
        sm:      '2px',
        DEFAULT: '2px',
        md:      '2px',
        lg:      '4px',
        xl:      '4px',
        '2xl':   '4px',
        '3xl':   '4px',
        full:    '9999px',
      },
      boxShadow: {
        none:    'none',
        sm:      'none',
        DEFAULT: 'none',
        md:      'none',
        lg:      'none',
        xl:      'none',
        card:    'none',
      },
    },
  },
  plugins: [],
}
