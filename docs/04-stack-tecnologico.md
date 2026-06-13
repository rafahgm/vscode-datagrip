# 04 — Stack Tecnológico

## Resumo

| Camada | Escolha | Observação |
|--------|---------|------------|
| Linguagem | **TypeScript** (strict) | Host e UI |
| Plataforma | **VSCode Extension API** | `engines.vscode` mínimo a definir (sugerido `^1.90`) |
| Runtime | Node.js do Electron do VSCode | Ver versão alvo abaixo |
| Bundler (host) | **esbuild** | Rápido; um bundle CommonJS p/ `dist/extension.js` |
| UI da webview | **Vue 3 + TypeScript** + bundler próprio (Vite) | Build separado para `dist/ui/` |
| Grade de dados | **TanStack Table + TanStack Virtual** (adaptadores Vue) | Headless: controle total de DOM/tema/a11y + virtualização |
| Editor SQL | `<textarea>` no MVP → **CodeMirror 6** depois | Highlight/auto-complete em fase posterior |
| Lint/format | ESLint via `@antfu/eslint-config` (sem Prettier) | Formatação por regras stylistic do ESLint |
| Testes | `@vscode/test-electron` (integração) + **Vitest/Mocha** (unit) | Ver [08](08-setup-desenvolvimento.md) |
| Empacotamento | `@vscode/vsce` | Gera `.vsix` |

> Versão alvo de Node/Electron: alinhar ao VSCode mínimo suportado. Documentar a versão
> exata no `package.json` (`engines`) e no ADR de SQLite, pois ela determina se
> `node:sqlite` está disponível.

## Drivers de banco (dependências de runtime)

| Banco | Pacote npm | Escopo | Por quê |
|-------|-----------|--------|---------|
| PostgreSQL | **`pg`** | MVP | Driver padrão, puro JS (sem build nativo), suporta TLS e parâmetros |
| MariaDB / MySQL | **`mysql2`** | MVP | Puro JS, prepared statements, promessas, TLS |
| SQLite | **`node:sqlite`** (embutido) | MVP | Zero deps, sem build nativo. Ver condição abaixo |
| Redis | **`ioredis`** | **Pós-MVP** | Robusto, cluster/sentinel, tipos de comando completos |

### SQLite
**Decisão: `node:sqlite`.** (módulo embutido do Node a partir da v22): zero dependências,
sem build nativo, multiplataforma trivial — o que simplifica CI e empacotamento.

> ⚠️ **Condição:** só é viável se a versão de **Electron do VSCode alvo embutir Node ≥ 22**.
> Verificar isso na Milestone 5 (confira o Node do Electron da versão mínima em
> `engines.vscode`) e **registrar um ADR** confirmando a escolha. Se a condição não se
> cumprir, usar os fallbacks abaixo na ordem indicada.

Fallbacks, caso `node:sqlite` não esteja disponível na versão alvo:
- **`better-sqlite3`** — síncrono e rápido, mas módulo **nativo**: exige *rebuild para o
  Electron do VSCode* e binários por plataforma (complica CI/empacotamento).
- **`sql.js`** (WASM) — sem build nativo, multiplataforma trivial; custo de
  performance/memória e o arquivo é carregado em memória. Plano C.

> Como o SQLite fica atrás da interface `DatabaseDriver`, trocar a implementação não afeta
> a UI nem os demais drivers.

> **Nota:** `ioredis` (Redis) é dependência de uma fase **pós-MVP**; só será adicionado
> quando o Redis entrar (ver [roadmap](07-roadmap.md)).

## Módulos nativos

Se um driver nativo for usado (`better-sqlite3`), atenção:
- Precisa ser **recompilado contra o ABI do Electron** do VSCode, não o Node do sistema.
- Empacotar binários para **win32-x64, darwin-x64, darwin-arm64, linux-x64** (no mínimo).
- Considerar publicar VSIX por plataforma (`vsce package --target`) ou usar prebuilds.
- Drivers `pg`, `mysql2` e `ioredis` são **puro JS** — sem essa complicação.

## Dependências de desenvolvimento (sugestão)

- `typescript`, `@types/node`, `@types/vscode`
- `esbuild` (host)
- `vue`, `@tanstack/vue-table`, `@tanstack/vue-virtual` (UI)
- `vite`, `@vitejs/plugin-vue`, `vue-tsc` (build/type-check da UI)
- `eslint`, `@antfu/eslint-config` (traz TypeScript + Vue + stylistic)
- `@vscode/test-electron`, `mocha` **ou** `vitest`, `@types/mocha`
- `@vscode/vsce`

## Estrutura de build

- **Host:** esbuild → `dist/extension.js` (CommonJS, externals: `vscode` e binários nativos).
- **UI da webview:** **Vite** (com `@vitejs/plugin-vue`) → `dist/ui/` (bundle de browser; sem
  Node APIs). Um único entry por painel ou um app que roteia por tipo de painel.
- Scripts `build`, `watch`, `package` orquestram host (esbuild) + UI (Vite). Detalhe em
  [08](08-setup-desenvolvimento.md).

## Por que essas escolhas (rápido)

- **TypeScript estrito**: contrato de driver e mensagens host↔webview ficam type-safe.
- **esbuild**: build de extensão rápido, recomendado pela própria doc do VSCode.
- **Drivers puro-JS** sempre que possível: empacotamento multiplataforma simples; o único
  ponto de fricção é o SQLite, isolado atrás da interface de driver.
- **Webview isolada**: segurança (CSP) e UI rica sem acoplar Node à camada visual.
- **Vue 3 + TanStack headless**: componentização para uma UI que cresce; a grade headless dá
  controle total do DOM, do tema (`--vscode-*`) e da acessibilidade, com virtualização para
  páginas grandes.
