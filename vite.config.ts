import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const rootDir = fileURLToPath(new URL('.', import.meta.url))

// A UI do webview é um app Vue independente, buscado pelo host a partir de `dist/ui`.
// `base: './'` garante caminhos relativos válidos dentro do sandbox da webview.
export default defineConfig({
  root: resolve(rootDir, 'ui'),
  base: './',
  plugins: [vue()],
  build: {
    outDir: resolve(rootDir, 'dist/ui'),
    emptyOutDir: true,
    sourcemap: true,
  },
})
