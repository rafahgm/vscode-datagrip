const esbuild = require('esbuild')

const watch = process.argv.includes('--watch')

async function main() {
  const ctx = await esbuild.context({
    entryPoints: ['src/extension.ts'],
    bundle: true,
    outfile: 'dist/extension.js',
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    // `vscode` é fornecido pelo runtime do editor; nunca empacotar.
    external: ['vscode'],
    sourcemap: true,
    logLevel: 'info',
  })

  if (watch) {
    await ctx.watch()
    console.log('[esbuild] observando alterações do host...')
  }
  else {
    await ctx.rebuild()
    await ctx.dispose()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
