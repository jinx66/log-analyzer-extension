import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './', // ✅ 相对路径，保证 Chrome 插件加载资源正确
  build: {
    outDir: 'dist',
    emptyOutDir: true
  },
  plugins: [vue()]
})