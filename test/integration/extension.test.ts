import * as assert from 'node:assert'
import * as vscode from 'vscode'

const EXTENSION_ID = 'rafael.vscode-db-explorer'

describe('extensão DB Explorer', () => {
  it('a extensão está presente e ativa', async () => {
    const ext = vscode.extensions.getExtension(EXTENSION_ID)
    assert.ok(ext, `extensão ${EXTENSION_ID} deveria estar instalada`)
    await ext.activate()
    assert.strictEqual(ext.isActive, true)
  })

  it('os comandos do DB Explorer estão registrados', async () => {
    const commands = await vscode.commands.getCommands(true)
    assert.ok(commands.includes('dbExplorer.addConnection'))
    assert.ok(commands.includes('dbExplorer.refresh'))
  })
})
