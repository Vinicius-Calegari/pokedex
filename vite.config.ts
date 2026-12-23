import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './', // funciona em qualquer pasta (GitHub Pages)
  plugins: [react()],
  build: { chunkSizeWarningLimit: 700 },
})
