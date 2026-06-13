# 03 — Arquitetura

## Princípios

1. **Separação host ↔ webview.** Acesso a banco roda só no Extension Host (Node). A UI rica
   (grade, editor) roda em webviews isoladas e se comunica por mensagens.
2. **Drivers atrás de uma interface comum.** A UI e os providers de árvore nunca conhecem
   `pg`, `mysql2`, etc. — só a interface `DatabaseDriver`.
3. **Metadados sob demanda.** Nada é carregado até o usuário expandir/abrir.
4. **Estado de conexão centralizado** no `ConnectionManager`.

## Visão em camadas

```
┌──────────────────────────────────────────────────────────────────┐
│                        VSCode Extension Host (Node)                │
│                                                                    │
│  extension.ts (ativação, registro de comandos/providers)           │
│        │                                                           │
│        ├── commands/          (handlers: conectar, abrir tabela…)  │
│        │                                                           │
│        ├── tree/   TreeDataProvider  ── lê metadados ──┐           │
│        │                                               │           │
│        ├── connections/  ConnectionManager ────────────┤           │
│        │        • estado das conexões                  │           │
│        │        • persistência (config setting)        │           │
│        │        • SecretStorage (senhas)               │           │
│        │                                               ▼           │
│        ├── drivers/  DatabaseDriver (interface)                    │
│        │     ├── postgres/  (pg)                                   │
│        │     ├── mysql/     (mysql2)                               │
│        │     ├── sqlite/    (better-sqlite3 | node:sqlite)         │
│        │     └── redis/     (ioredis)                              │
│        │                                                           │
│        └── webview/  WebviewPanelManager  ◀── postMessage ──┐      │
│                                                             │      │
└─────────────────────────────────────────────────────────────┼──────┘
                                                              │
        ┌─────────────────────────────────────────────────────▼──────┐
        │             Webview (sandbox HTML/JS — sem Node)            │
        │   ui/  • Grade de dados virtualizada                        │
        │        • Editor SQL                                         │
        │        • Visualizador de valores Redis                      │
        │   (fala com o host só por mensagens tipadas)                │
        └────────────────────────────────────────────────────────────┘
```

## Componentes

### `extension.ts`
Ponto de entrada. No `activate()`: instancia `ConnectionManager`, registra o
`TreeDataProvider`, os comandos e o `WebviewPanelManager`. No `deactivate()`: fecha
conexões abertas.

### `ConnectionManager` (`connections/`)
- Mantém o catálogo de fontes de dados e o estado de cada conexão
  (`disconnected | connecting | connected | error`).
- Cria o driver certo a partir do tipo da fonte.
- Persiste configs (sem senha) e lê/grava senhas na `SecretStorage`.
- Expõe eventos (`onDidChangeConnections`) para a árvore reagir.
- Gerencia pool/ciclo de vida (abrir, fechar, timeout de ociosidade — RNF-08).

### Drivers (`drivers/`)
Cada driver implementa `DatabaseDriver` (ver
[05](05-modelo-de-dados-e-drivers.md)): `connect`, `testConnection`, `disconnect`,
`listMetadata(level, parent)`, `previewTable(ref, page)`, `runQuery(sql, params)`,
`quoteIdentifier`, capacidades (`supportsSql`, etc.). Redis implementa a mesma interface
mas marca `supportsSql = false` e mapeia "metadados" para keys/namespaces.

### TreeDataProvider (`tree/`)
Implementa `vscode.TreeDataProvider<DbTreeNode>`. `getChildren` chama
`driver.listMetadata` no nível apropriado. Lazy por construção. Reage a eventos do
`ConnectionManager` via `onDidChangeTreeData`.

### WebviewPanelManager (`webview/`)
- Cria/reusa painéis de webview para "dados da tabela" e "editor SQL".
- Define o protocolo de mensagens **tipado** entre host e webview.
- Serializa result sets (com tratamento de tipos — datas, JSON, bytes) antes de enviar.
- Reabre painéis após reload (serialização de estado da webview).

### UI da webview (`ui/`)
App **Vue 3 + TypeScript** (build Vite, separado do host) com:
- Grade de dados virtualizada com **TanStack Table + TanStack Virtual** (paginação/ordenação/
  filtro disparam mensagens ao host).
- Editor SQL (textarea/CodeMirror) com botão executar / executar seleção.
- Visualizador de valor Redis por tipo (pós-MVP).
Respeita o tema do VSCode via variáveis CSS injetadas.

## Fluxos principais

### Abrir dados de uma tabela
```
Usuário dá duplo-clique no nó da tabela
  → comando "openTableData" (commands/)
  → WebviewPanelManager abre/foca painel e envia "init {tableRef, page:0}"
  → webview pede dados → host chama driver.previewTable(ref, page)
  → driver monta SELECT paginado parametrizado + quoteIdentifier
  → host serializa rows/colunas → postMessage("data", payload)
  → grade renderiza; ações (sort/filter/page) repetem o ciclo
```

### Executar consulta SQL
```
Usuário abre editor SQL (associado a uma conexão) e clica Executar
  → webview envia "runQuery {sql, mode: 'selection'|'statement'|'all'}"
  → host divide statements, chama driver.runQuery para cada um
  → SELECT → grid; DML/DDL → linhas afetadas + tempo
  → erro → postMessage("error", {message}) exibido no painel
```

### Persistência
A config de conexão (**senha nunca entra aqui**) é uma **configuração do VSCode**:
`dbExplorer.connections` (array de `DataSourceConfig` sem senha), declarada em
`contributes.configuration` com JSON schema. Isso entrega de graça: validação, edição
manual, escopo usuário/workspace nativo e Settings Sync.

Dois escopos, ambos cobertos pelo mesmo setting:

- **Perfil do usuário (padrão):** valor em *User settings* — disponível em qualquer
  workspace e sincronizável via Settings Sync.
- **Workspace (opt-in):** valor em *Workspace settings* (`.vscode/settings.json`),
  versionável e compartilhável com o time via git. **Nunca** contém senha.

**Merge manual de escopos.** Settings de array **não** fazem deep-merge entre escopos (o
workspace substituiria o usuário). Por isso o `ConnectionManager`:
1. Lê `workspace.getConfiguration('dbExplorer').inspect('connections')`.
2. Concatena `globalValue ?? []` + `workspaceValue ?? []`, deduplicando por `id`
   (workspace tem precedência) e marcando a origem de cada conexão.
3. Ao gravar/editar, escreve com `update('connections', novoArray, target)` onde `target` é
   `ConfigurationTarget.Global` ou `ConfigurationTarget.Workspace` conforme o escopo escolhido
   pelo usuário no diálogo de conexão.

- **Senhas:** `context.secrets` (`SecretStorage`), chaveadas por `id` da conexão —
  independentemente do escopo da config. Conexões de workspace compartilhadas: cada
  desenvolvedor informa a própria senha no primeiro `connect`, que fica só na sua
  `SecretStorage` local.
- **Histórico de queries:** `context.globalState`, limitado a N por conexão.

## Segurança (resumo — detalhes em RNF-03)
- Senhas só na `SecretStorage`.
- TLS opcional para PG/MySQL.
- Queries parametrizadas; identificadores via `quoteIdentifier` do driver.
- `Content-Security-Policy` restritiva nas webviews; `localResourceRoots` limitado a
  `media/` e ao bundle da UI; sem `eval`/CDNs externas.
- Segredos nunca escritos em logs nem em mensagens de telemetria.

## Concorrência e ciclo de vida
- Uma operação de query por conexão por vez no MVP (fila simples); pode evoluir para pool.
- Conexões ociosas fecham após timeout configurável.
- `deactivate()` fecha tudo de forma limpa.

## Decisões tomadas
- **Driver de SQLite:** `node:sqlite` (embutido no Node 22+), **condicionado** a confirmar
  que o Electron do VSCode alvo embute Node ≥ 22. Fallbacks documentados em
  [04](04-stack-tecnologico.md#sqlite). Confirmar e registrar em ADR na Milestone 5.
- **Persistência de conexões:** setting `dbExplorer.connections` via
  `contributes.configuration`, escopo usuário (padrão) + workspace (opt-in), com merge manual
  de escopos (ver seção [Persistência](#persistência)).
- **UI da webview:** **Vue 3 + TypeScript**, build com Vite.
- **Grade de dados:** **TanStack Table + TanStack Virtual** (adaptadores Vue), headless.
- **Escopo do MVP:** relacionais (PG, MySQL/MariaDB, SQLite). **Redis fica pós-MVP.**

## Decisões em aberto (viram ADRs quando resolvidas)
- Confirmar disponibilidade de `node:sqlite` na versão de Electron alvo (Milestone 5).
- Editor SQL: `<textarea>` no MVP → CodeMirror 6 depois (sem bloquear o MVP).
