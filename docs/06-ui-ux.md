# 06 — UI/UX

## Pontos de integração com o VSCode (`package.json` `contributes`)

### View container + view (barra lateral)
- Um **viewContainer** próprio na Activity Bar (ícone de banco), id ex. `dbExplorer`.
- Uma **view** do tipo árvore dentro dele, id ex. `dbExplorer.connections`.
- Um item de boas-vindas (`viewsWelcome`) quando não há conexões: botão "Nova conexão".

### Comandos (`contributes.commands`)
| Command id | Título | Onde aparece |
|------------|--------|--------------|
| `dbExplorer.addConnection` | Nova conexão | título da view, paleta |
| `dbExplorer.editConnection` | Editar conexão | menu de contexto do nó conexão |
| `dbExplorer.removeConnection` | Remover conexão | menu de contexto |
| `dbExplorer.testConnection` | Testar conexão | diálogo de conexão / contexto |
| `dbExplorer.connect` / `disconnect` | Conectar / Desconectar | contexto do nó conexão |
| `dbExplorer.refreshNode` | Atualizar | contexto / título |
| `dbExplorer.openTableData` | Abrir dados | duplo-clique e contexto de tabela/view |
| `dbExplorer.newQuery` | Nova consulta SQL | contexto de conexão/banco (só se `supportsSql`) |
| `dbExplorer.runQuery` | Executar | dentro do editor SQL |
| `dbExplorer.runStatement` | Executar instrução | editor SQL (statement sob cursor) |
| `dbExplorer.copyValue` / `exportResult` | Copiar / Exportar | grade |

- Use **`when` clauses** e `contextValue` nos nós para mostrar comandos certos (ex.:
  `viewItem == table`, `viewItem == connection.connected`). Itens de SQL só quando
  `supportsSql`.

### Configurações (`contributes.configuration`)
- `dbExplorer.connections` — **array de conexões** (`DataSourceConfig` sem senha), com JSON
  schema declarado. É a persistência das conexões (escopo usuário/workspace); ver
  [arquitetura](03-arquitetura.md#persistência).
- `dbExplorer.pageSize` (default 100)
- `dbExplorer.idleTimeoutMs` (fechar conexão ociosa)
- `dbExplorer.confirmDangerousQueries` (avisar em DELETE/DROP sem WHERE) — fase posterior
- 🔵 (pós-MVP) `dbExplorer.redis.keyScanCount` (batch do SCAN)

## Árvore (TreeView)

- **Ícones** por `contextValue`/`MetaLevel`: conexão (com badge de estado), database,
  schema, pasta Tabelas/Views, tabela, view, coluna (PK destacada), índice. 🔵 (pós-MVP)
  Redis: db, pasta de namespace, key por tipo (string/hash/list/set/zset/stream).
- **Estado da conexão** refletido no ícone/descrição: desconectado, conectando (spinner),
  conectado, erro (com tooltip da mensagem).
- **Lazy expand**: `collapsibleState = Collapsed` quando `hasChildren`.
- **Duplo-clique** numa tabela → `openTableData`. **Enter** também.
- **Refresh** por nó e no título da view.

## Diálogo de conexão

Sem API nativa de formulário rico → duas opções:
1. **Sequência de `QuickPick`/`InputBox`** (MVP rápido): escolher tipo → preencher campos
   passo a passo → testar → salvar. Simples, sem webview.
2. **Webview de formulário** (melhor UX): um painel com formulário por tipo de banco,
   botão "Testar conexão" e "Salvar".

> **Recomendação:** MVP com `QuickPick`/`InputBox` (RF-01..RF-04); migrar para webview de
> formulário em fase posterior. Senha sempre via `InputBox` com `password: true` e gravada na
> `SecretStorage`.

O fluxo inclui a escolha do **escopo de persistência** (RF-06): _Usuário_ (padrão, grava em
User settings) ou _Workspace_ (opt-in, grava em `.vscode/settings.json`, **sem** senha). O
host escreve em `dbExplorer.connections` no `ConfigurationTarget` correspondente.

## Webview da grade de dados

Painel (`WebviewPanel`) aberto ao lado do editor. App **Vue 3**; grade com **TanStack Table
+ TanStack Virtual** (headless — render e tema sob nosso controle). Conteúdo:

- **Cabeçalho**: nome da tabela/conexão, contador de linhas/página, controles de paginação
  (◀ ▶, ir para página), botão atualizar.
- **Grade virtualizada**: colunas redimensionáveis; ordenação ao clicar no cabeçalho
  (dispara nova `PageRequest` ao host — ordenação no servidor); linha de cabeçalho fixa.
- **Filtro**: barra simples por coluna (operador + valor) → vira `WHERE` no host.
- **Render de tipos** (RF-17): `NULL` em itálico/cinza distinto de `''`; JSON com botão
  "expandir"; datas formatadas; bytes/BLOB como `‹binary 1.2 KB›`.
- **Ações de célula/linha**: copiar valor, copiar linha (TSV/JSON), exportar visível
  (CSV/JSON).
- **Tema**: usar variáveis CSS do VSCode (`--vscode-*`) para cores/typografia; suportar alto
  contraste; navegação por teclado (setas, Home/End, PageUp/Down).

### Protocolo de mensagens host ↔ webview (tipado)
```
host → webview:  { type: 'init', source, columns?, capabilities }
                 { type: 'data', payload: ResultSet, page }
                 { type: 'error', message }
webview → host:  { type: 'requestPage', page: PageRequest }
                 { type: 'export', format: 'csv' | 'json' }
                 { type: 'copy', selection }
```

## Webview/editor de consulta SQL

- Abrir via `newQuery` numa conexão relacional. MVP: webview com `<textarea>` + botão
  Executar / Executar seleção; evoluir para **CodeMirror 6** (highlight; autocomplete só
  pós-MVP).
- Resultado renderiza na **mesma grade**. `SELECT` → grid; DML/DDL → "N linhas afetadas em
  X ms"; erro → painel de erro com a mensagem do servidor (RF-21/22).
- **Executar seleção / instrução sob cursor** (RF-23): split por `;` respeitando strings.
- **Histórico** (RF-24): lista das últimas N queries por conexão, recarregáveis.
- **Redis** (fase posterior, RF-25): console de comandos no lugar do SQL.

## Acessibilidade e i18n
- Todos os controles navegáveis por teclado; foco visível; rótulos ARIA na grade.
- Strings de UI centralizadas para futura tradução; pt-BR como idioma base.

## CSP da webview (segurança)
- `Content-Security-Policy` restritiva com nonce nos scripts.
- `localResourceRoots` limitado a `dist/ui/` e `media/`.
- Sem recursos externos (CDN), sem `eval`.
