import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Khi dev, /api đi tới backend NestJS (be/, cổng 3000) để cookie đăng nhập dùng chung tên miền.
    proxy: { '/api': 'http://localhost:3000' },
  },
})
