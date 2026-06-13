import * as vscode from 'vscode'

/**
 * Nó genérico da árvore de conexões. Evolui na Milestone 2/3 para representar
 * conexões, bancos, esquemas, tabelas e colunas (ver docs/05).
 */
export interface DbTreeNode {
  readonly item: vscode.TreeItem
}

export class ConnectionsTreeProvider implements vscode.TreeDataProvider<DbTreeNode> {
  private readonly onDidChangeTreeDataEmitter = new vscode.EventEmitter<
    DbTreeNode | undefined | void
  >()

  readonly onDidChangeTreeData = this.onDidChangeTreeDataEmitter.event

  refresh(): void {
    this.onDidChangeTreeDataEmitter.fire()
  }

  getTreeItem(element: DbTreeNode): vscode.TreeItem {
    return element.item
  }

  getChildren(): DbTreeNode[] {
    // Ainda não há conexões; a árvore vazia faz o VSCode exibir a view de
    // boas-vindas (viewsWelcome) com o botão "Nova conexão".
    return []
  }
}
