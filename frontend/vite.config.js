import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/auth': 'http://127.0.0.1:8000',
      '/requests': 'http://127.0.0.1:8000',
      '/volunteers': 'http://127.0.0.1:8000',
      '/assignments': 'http://127.0.0.1:8000',
      '/organizations': 'http://127.0.0.1:8000',
      '/resources': 'http://127.0.0.1:8000',
      '/shelters': 'http://127.0.0.1:8000',
      '/analytics': 'http://127.0.0.1:8000',
      '/notifications': 'http://127.0.0.1:8000',
      '/activity-logs': 'http://127.0.0.1:8000',
      '/locations': 'http://127.0.0.1:8000',
      '/uploads': 'http://127.0.0.1:8000',
      '/health': 'http://127.0.0.1:8000',
      '/ws': {
        target: 'ws://127.0.0.1:8000',
        ws: true
      }
    }
  }
})
