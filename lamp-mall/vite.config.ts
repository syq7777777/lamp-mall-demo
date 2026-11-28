import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const entry = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// 三个独立入口：
//   顾客端    /          → index.html
//   商家端    /merchant/  → merchant/index.html
//   平台管理端 /admin/     → admin/index.html
//
// host: '0.0.0.0' 表示监听所有网卡，同一局域网的其他电脑可以通过
// http://本机IPv4:5173/ 之类的地址访问（不是公网地址）。
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8000',
      '/media': 'http://127.0.0.1:8000',
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        customer: entry('./index.html'),
        merchant: entry('./merchant/index.html'),
        admin: entry('./admin/index.html'),
      },
    },
  },
})
