import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './', // ✅ 相对路径，保证 Chrome 插件加载资源正确
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500, // 提高警告阈值至 1500 KB
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'vendor'; // 将第三方包拆分到 vendor.js
          }
        }
      }
    }
  },
  plugins: [vue()]
})