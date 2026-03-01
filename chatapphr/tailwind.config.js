/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './lib/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        ink: '#1a1a2e',
        accent: '#0088cc',
        hrBubble: '#f0f4f8',
        aiBubble: '#e8f4fd',
        panel: '#f7f9fc'
      },
      boxShadow: {
        card: '0 10px 30px rgba(0, 0, 0, 0.08)'
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: 0, transform: 'translateY(8px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' }
        },
        pulseDots: {
          '0%, 80%, 100%': { opacity: 0.2 },
          '40%': { opacity: 1 }
        }
      },
      animation: {
        fadeInUp: 'fadeInUp 0.25s ease',
        pulseDots: 'pulseDots 1.2s infinite'
      }
    }
  },
  plugins: []
};
