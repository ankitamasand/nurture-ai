import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The browser only talks to its own origin; Vite forwards /api/* to FastAPI.
// Production can do the same with one domain and /api routed to the backend.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Articles live in /content/articles (shared with the backend), one level above web/
    fs: { allow: ['..'] },
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
