import { defineConfig } from 'vite'

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'mini',
  },
  resolve: {
    alias: {
      mini: '/src/core',
      'mini/jsx-runtime': '/src/core/jsx-runtime.ts',
      'mini/jsx-dev-runtime': '/src/core/jsx-dev-runtime.ts',
    },
  },
})
