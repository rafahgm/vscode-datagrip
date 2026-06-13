# 05 — Modelo de Dados e Drivers

Este é o contrato central do projeto. **A UI e a árvore dependem só desta interface**, nunca
de um driver concreto. Os tipos abaixo são guia de design (TypeScript); ajuste nomes na
implementação mantendo a semântica.

## Modelos compartilhados

```ts
export type DbKind = 'postgres' | 'mysql' | 'sqlite' | 'redis'

export interface DataSourceConfig {
  id: string // uuid
  kind: DbKind
  label: string
  // relacional (não usado por sqlite/redis da mesma forma)
  host?: string
  port?: number
  user?: string
  database?: string // banco/esquema padrão
  // sqlite
  file?: string // caminho do arquivo
  // redis
  redisDb?: number // índice do db (0..15)
  keyPrefixSeparator?: string// padrão ':'
  // comum
  ssl?: SslConfig | boolean
  connectionUrl?: string // alternativa aos campos acima
  // senha NUNCA aqui — vai para SecretStorage, chaveada por id
}

export type ConnectionState
  = | 'disconnected' | 'connecting' | 'connected' | 'error'

export interface DriverCapabilities {
  supportsSql: boolean // false para redis
  supportsSchemas: boolean // true pg; false mysql/sqlite (mysql usa "databases")
  supportsMultipleDatabases: boolean
  supportsTransactions: boolean
}
```

### Metadados (árvore)

A árvore é genérica: cada nó tem um nível e um pai. O driver decide o que cada nível
significa. Níveis canônicos:

```ts
export type MetaLevel
  = | 'server' // raiz da conexão
    | 'database' // um banco (mysql/sqlite: o próprio arquivo/db; pg: database)
    | 'schema' // pg: schema; mysql/sqlite: pode ser pulado
    | 'tableGroup' // pasta "Tabelas" / "Views"
    | 'table' | 'view'
    | 'column' | 'index'
  // redis:
    | 'redisDb' | 'redisKeyspace' | 'redisKey'

export interface MetaNode {
  level: MetaLevel
  id: string // único e estável dentro da conexão
  label: string
  // referência hierárquica para montar queries depois
  ref: ObjectRef
  hasChildren: boolean // controla expansibilidade na árvore
  detail?: string // ex.: tipo da coluna, tipo da key redis
  icon?: string // chave de ícone
}

export interface ObjectRef {
  database?: string
  schema?: string
  name?: string // tabela/view/coluna/key
  redisKey?: string
}
```

### Result set (grade e queries)

```ts
export interface ColumnMeta {
  name: string
  dataType: string // tipo cru reportado pelo banco
  nullable?: boolean
  isPrimaryKey?: boolean
}

export type CellValue
  = | string | number | boolean | null
    | { kind: 'json', text: string }
    | { kind: 'bytes', sizeBytes: number, preview?: string }
    | { kind: 'date', iso: string }

export interface ResultSet {
  columns: ColumnMeta[]
  rows: CellValue[][]
  rowCount?: number // total quando conhecido
  affectedRows?: number // DML
  durationMs: number
  truncated?: boolean // se a página foi limitada
}

export interface PageRequest {
  offset: number
  limit: number
  orderBy?: { column: string, dir: 'asc' | 'desc' }[]
  filter?: { column: string, op: FilterOp, value: unknown }[]
}
export type FilterOp = 'eq' | 'neq' | 'like' | 'gt' | 'lt' | 'isNull' | 'notNull'
```

## Interface `DatabaseDriver`

```ts
export interface DatabaseDriver {
  readonly kind: DbKind
  readonly capabilities: DriverCapabilities

  // ciclo de vida
  testConnection: (cfg: DataSourceConfig, secret?: string) => Promise<void> // lança em falha
  connect: (cfg: DataSourceConfig, secret?: string) => Promise<void>
  disconnect: () => Promise<void>
  isConnected: () => boolean

  // navegação (lazy): retorna filhos de um nó (ou da raiz se parent === undefined)
  listChildren: (parent?: MetaNode) => Promise<MetaNode[]>

  // dados
  previewTable: (ref: ObjectRef, page: PageRequest) => Promise<ResultSet>

  // sql (só se capabilities.supportsSql)
  runQuery?: (sql: string, params?: unknown[]) => Promise<ResultSet>

  // util
  quoteIdentifier: (id: string) => string // escapa nome de tabela/coluna
}
```

> O host injeta a senha (lida da `SecretStorage`) em `connect`/`testConnection`. O driver
> nunca lê segredo direto.

## Especificidades por banco

### PostgreSQL (`pg`)
- Hierarquia: `server → database → schema → tableGroup(Tabelas/Views) → table → column/index`.
- `quoteIdentifier`: aspas duplas, dobrando aspas internas (`"my""col"`).
- Preview: `SELECT * FROM "schema"."tabela" ORDER BY ... LIMIT $1 OFFSET $2`.
- `rowCount` total via `SELECT count(*)` opcional (pode ser caro — tornar opt-in).
- Tipos: mapear `json/jsonb` → `{kind:'json'}`, `bytea` → `{kind:'bytes'}`,
  `timestamp*/date` → `{kind:'date'}`.
- TLS via opção `ssl`.

### MySQL / MariaDB (`mysql2`)
- Não tem schemas no sentido do PG; "schema" == "database". Hierarquia:
  `server → database → tableGroup → table → column/index` (pular nível `schema`).
- `quoteIdentifier`: crase, dobrando crases internas (`` `my``col` ``).
- Preview com `LIMIT ? OFFSET ?` e placeholders `?`.
- Tipos: `JSON` → json; `BLOB`/binários → bytes; `DATETIME/TIMESTAMP` → date.
- TLS via `ssl`.

### SQLite (`node:sqlite` — ver [04](04-stack-tecnologico.md#sqlite))
- Um arquivo = um "database". Sem schemas. Hierarquia:
  `server(arquivo) → tableGroup → table → column/index`.
- Metadados via `sqlite_master` / `PRAGMA table_info(...)` / `PRAGMA index_list(...)`.
- `quoteIdentifier`: aspas duplas (como PG).
- `supportsSql = true`; sem conexões de rede (caminho de arquivo, modo readonly opcional).

### Redis (`ioredis`)
> 🔵 **Pós-MVP.** Design documentado para implementação **futura** (Redis não faz parte do
> MVP). A interface `DatabaseDriver` já o acomoda sem mudanças.

- `supportsSql = false`; `runQuery` ausente (ou console de comandos em fase posterior).
- Hierarquia: `server → redisDb(0..15) → redisKeyspace(prefixos) → redisKey`.
- Navegação de keys via **`SCAN`** com `MATCH prefixo*` (NUNCA `KEYS *` em produção).
- Agrupar por separador (`keyPrefixSeparator`, padrão `:`) para montar "pastas".
- `previewTable(ref)` para uma key retorna o valor conforme tipo (`TYPE key`):
  - string → 1 linha; hash → linhas campo/valor; list/set/zset → linhas indexadas;
    stream → entradas.
- Sem `quoteIdentifier` real (retornar id como veio).

## Regras de implementação (inegociáveis)
1. **Parametrização**: valores sempre via placeholders do driver; identificadores via
   `quoteIdentifier`. Nunca concatenar entrada do usuário em SQL.
2. **Lazy**: `listChildren` busca só o nível pedido.
3. **Serialização**: converter tipos não-JSON-safe (datas, BigInt, Buffer) para as variantes
   de `CellValue` **antes** de mandar para a webview.
4. **Erros**: lançar `Error` com mensagem amigável; o host decide como exibir.
5. **Capacidades**: a UI consulta `capabilities` para habilitar/ocultar o editor SQL etc.
