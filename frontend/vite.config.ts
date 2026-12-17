import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  // En desenvolupament, l'API la serveix el backend (cd backend && npm run dev)
  server: { proxy: { '/api': 'http://127.0.0.1:4180' } },
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 1500 },
})
