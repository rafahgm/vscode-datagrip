import antfu from '@antfu/eslint-config'

export default antfu(
  {
    type: 'lib',
    typescript: true,
    vue: true,
    // Formatação fica a cargo das regras stylistic do próprio ESLint (sem Prettier).
    stylistic: true,
    ignores: ['dist', 'out', 'node_modules', '.vscode-test'],
  },
  {
    // Scripts de build rodam no Node e podem usar `process`/`console` livremente.
    files: ['esbuild.js'],
    rules: {
      'no-console': 'off',
      'node/prefer-global/process': 'off',
    },
  },
)
