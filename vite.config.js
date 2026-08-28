import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/arsip-api': {
        target: 'https://api.arsip.go.id',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/arsip-api/, '')
      }
    }
  }
})
