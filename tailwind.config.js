/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#eff6ff',
          100: '#dbeafe',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#1e3a8a',
        },
      },
      animation: {
        'fade-in':    'fadeIn 0.4s ease-in-out',
        'slide-up':   'slideUp 0.45s ease-out',
        'bounce-in':  'bounceIn 0.5s ease-out',
        'spin-slow':  'spin 3s linear infinite',
        'shimmer':    'shimmer 1.8s infinite',
        'float':      'float 3s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn:    { '0%': { opacity: '0' },                                   '100%': { opacity: '1' } },
        slideUp:   { '0%': { opacity: '0', transform: 'translateY(20px)' },    '100%': { opacity: '1', transform: 'translateY(0)' } },
        bounceIn:  { '0%': { opacity: '0', transform: 'scale(0.9)' }, '60%': { transform: 'scale(1.03)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        shimmer:   { '0%': { backgroundPosition: '-200% 0' },                  '100%': { backgroundPosition: '200% 0' } },
        float:     { '0%, 100%': { transform: 'translateY(0)' },               '50%': { transform: 'translateY(-8px)' } },
        pulseGlow: { '0%, 100%': { boxShadow: '0 0 20px rgba(59,130,246,0.3)' }, '50%': { boxShadow: '0 0 40px rgba(59,130,246,0.6)' } },
      },
      boxShadow: {
        'glow-blue':   '0 0 30px rgba(59,130,246,0.3), 0 0 60px rgba(59,130,246,0.1)',
        'glow-cyan':   '0 0 30px rgba(6,182,212,0.25), 0 0 60px rgba(6,182,212,0.1)',
        'glow-green':  '0 0 25px rgba(16,185,129,0.3)',
        'glow-purple': '0 0 25px rgba(168,85,247,0.3)',
        'glow-red':    '0 0 25px rgba(239,68,68,0.3)',
      },
    },
  },
  plugins: [],
};
