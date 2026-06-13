import { defineConfig } from 'vitest/config'

// Apenas testes unitários (lógica pura). Os testes de integração ficam em
// `test/integration` e rodam na Extension Host via `npm run test:integration`.
export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.ts'],
  },
})
