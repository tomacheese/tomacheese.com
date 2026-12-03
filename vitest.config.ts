import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    vue(),
    {
      // Nuxt が注入する import.meta.dev / import.meta.client を、テストごとに globalThis から切り替えられるようにする
      name: 'test-nuxt-import-meta-flags',
      enforce: 'post',
      transform(code, id) {
        if (id.includes('node_modules')) return null
        const replaced = code.replace(
          /import\.meta\.(dev|client)\b/g,
          (_match, flag: string) =>
            `(globalThis.__TEST_NUXT_${flag.toUpperCase()}__ ?? false)`,
        )
        return replaced === code ? null : { code: replaced, map: null }
      },
    },
  ],
  test: {
    environment: 'happy-dom',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: [
        'node_modules/',
        '.nuxt/',
        '.output/',
        'coverage/',
        '**/*.d.ts',
        '**/*.config.*',
        'types/',
        'content/',
        'public/',
      ],
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
    // テストのグローバルセットアップ
    globals: true,
    setupFiles: ['./test/setup.ts'],
  },
  resolve: {
    alias: {
      '~': path.resolve(__dirname),
      '@': path.resolve(__dirname),
    },
  },
})
