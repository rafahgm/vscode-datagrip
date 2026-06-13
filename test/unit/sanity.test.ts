import { describe, expect, it } from 'vitest'

// Teste trivial só para validar que o runner unitário está configurado.
// A lógica real (quoting, paginação, serialização) é testada a partir da Milestone 3.
describe('sanity', () => {
  it('o ambiente de testes unitários funciona', () => {
    expect(1 + 1).toBe(2)
  })
})
