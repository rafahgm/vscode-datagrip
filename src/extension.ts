import * as vscode from 'vscode'
import { ConnectionsTreeProvider } from './tree/connections-tree-provider'

let output: vscode.OutputChannel | undefined

export function activate(context: vscode.ExtensionContext): void {
  output = vscode.window.createOutputChannel('DB Explorer')
  output.appendLine('DB Explorer ativado.')
  context.subscriptions.push(output)

  const treeProvider = new ConnectionsTreeProvider()
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('dbExplorer.connections', treeProvider),
  )

  context.subscriptions.push(
    vscode.commands.registerCommand('dbExplorer.addConnection', async () => {
      // Cadastro real de conexões chega na Milestone 2.
      await vscode.window.showInformationMessage(
        'Cadastro de conexões será implementado na Milestone 2.',
      )
    }),
    vscode.commands.registerCommand('dbExplorer.refresh', () => {
      treeProvider.refresh()
    }),
  )
}

export function deactivate(): void {
  // As conexões abertas serão fechadas aqui a partir da Milestone 2.
  output?.appendLine('DB Explorer desativado.')
}
