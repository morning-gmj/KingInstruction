/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dungeon: {
          950: '#0a0b10',
          900: '#11131b',
          850: '#161923',
          800: '#1e2230',
          700: '#2a3044',
        },
        king: {
          cyan: '#22d3ee',
          gold: '#f59e0b',
          miasma: '#a855f7',
          sos: '#ef4444',
        },
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '20%': { transform: 'translate(-2px, 1px)' },
          '40%': { transform: 'translate(2px, -1px)' },
          '60%': { transform: 'translate(-2px, -1px)' },
          '80%': { transform: 'translate(2px, 1px)' },
        },
        heartbeat: {
          '0%, 100%': { opacity: '0.35', transform: 'scale(1)' },
          '20%': { opacity: '0.75', transform: 'scale(1.03)' },
          '40%': { opacity: '0.45', transform: 'scale(1)' },
          '60%': { opacity: '0.85', transform: 'scale(1.04)' },
        },
        sosFlash: {
          '0%, 100%': { boxShadow: '0 0 0 2px rgba(239,68,68,0.9), inset 0 0 12px rgba(239,68,68,0.35)' },
          '50%': { boxShadow: '0 0 0 2px rgba(239,68,68,0.2), inset 0 0 4px rgba(239,68,68,0.08)' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        hitFlash: {
          '0%': { filter: 'brightness(2.2)', transform: 'translateX(-4px)' },
          '50%': { filter: 'brightness(1.4)', transform: 'translateX(4px)' },
          '100%': { filter: 'brightness(1)', transform: 'translateX(0)' },
        },
      },
      animation: {
        shake: 'shake 0.35s ease-in-out infinite',
        heartbeat: 'heartbeat 1.2s ease-in-out infinite',
        sosFlash: 'sosFlash 0.8s ease-in-out infinite',
        scanline: 'scanline 2.4s linear infinite',
        floatSlow: 'floatSlow 2.4s ease-in-out infinite',
        hitFlash: 'hitFlash 0.28s ease-out',
      },
    },
  },
  plugins: [],
};
