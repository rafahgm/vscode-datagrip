# 07 — Roadmap

Ordem sugerida de implementação. Cada milestone é entregável e testável de forma isolada.
Use os IDs de requisito de [02](02-requisitos.md) nos commits/PRs.

## Milestone 0 — Documentação ✅
Esta documentação. Concluída.

## Milestone 1 — Scaffolding da extensão ✅
**Objetivo:** uma extensão vazia que ativa, aparece na Activity Bar e tem build/test/debug
funcionando.
- [x] `package.json` com `engines.vscode`, `main`, `activationEvents`, `contributes`
      (viewContainer + view vazia + viewsWelcome + comandos + configuração).
- [x] TypeScript estrito, ESLint via `@antfu/eslint-config` (sem Prettier) configurado.
- [x] Build do host com esbuild + build da UI (Vue 3) com Vite (`build`/`watch` orquestrando
      os dois); `.vscode/launch.json` para F5.
- [x] Testes: unit runner (Vitest) + integração (`@vscode/test-cli`/`@vscode/test-electron`)
      rodando testes triviais que passam.
- [x] `extension.ts` com `activate`/`deactivate` e log de ativação (OutputChannel).
- [x] Estrutura inicial criada (`src/`, `src/tree/`, `ui/`, `test/`, `media/`). Subpastas de
      `drivers/`, `connections/`, etc. entram com suas milestones.
**Pronto:** `npm run build`, `npm run lint`, `npm test` e `npm run test:integration` passam;
F5 ("Run Extension") abre a Extension Host com a view "Conexões" vazia.

## Milestone 2 — Conexões + interface de driver (sem dados ainda)
**Objetivo:** modelar conexões e a interface de driver; CRUD de conexão.
- [ ] `DatabaseDriver`, modelos e tipos de [05](05-modelo-de-dados-e-drivers.md).
- [ ] Declarar o setting `dbExplorer.connections` em `contributes.configuration` com JSON
      schema (sem senha).
- [ ] `ConnectionManager` lendo/gravando esse setting com merge manual de escopos
      usuário+workspace (via `inspect()`) e `SecretStorage` para senhas. (RF-06)
- [ ] Fluxo de criar/editar/remover/testar conexão via QuickPick/InputBox. (RF-01..04)
- [ ] Estado de conexão e eventos para a árvore. (RF-05)
**Pronto quando:** dá para cadastrar uma conexão, a senha vai pra SecretStorage e "Testar"
retorna sucesso/erro (com um driver stub ou o de PG já iniciado).

## Milestone 3 — PostgreSQL ponta-a-ponta (vertical slice)
**Objetivo:** primeiro banco completo — referência para os demais.
- [ ] Driver `pg`: connect/test/disconnect, `listChildren` (server→db→schema→tabelas→
      colunas/índices). (RF-08..13)
- [ ] `TreeDataProvider` consumindo o driver, lazy + refresh. (RF-11,12)
- [ ] Build da UI com Vite (Vue 3) e webview da grade com TanStack Table + Virtual +
      protocolo de mensagens tipado. (RF-14..17,19)
- [ ] `previewTable` com paginação/ordenação/filtro no servidor. (RF-15,16)
- [ ] Editor SQL básico (textarea) executando query → grade. (RF-20..24)
**Pronto quando:** conectar num PG real, navegar, abrir tabela com paginação e rodar um
`SELECT` funcionam.

## Milestone 4 — MySQL / MariaDB
- [ ] Driver `mysql2` implementando a mesma interface (ajustes de hierarquia e quoting). (05)
- [ ] Reuso total de árvore/grade/editor.
**Pronto quando:** mesmo fluxo do M3 funciona em MySQL/MariaDB sem mudar a UI.

## Milestone 5 — SQLite (fecha o MVP de bancos)
- [ ] Confirmar que o Electron do VSCode alvo embute Node ≥ 22 e **registrar ADR** fixando
      `node:sqlite` (ou acionar fallback `better-sqlite3`/`sql.js`). (04)
- [ ] Driver implementado (metadados via `sqlite_master`/`PRAGMA`). (05)
- [ ] Se cair em driver nativo: pipeline de empacotamento (rebuild p/ Electron, binários por
      SO). Com `node:sqlite`, nada disso é necessário. (04)
**Pronto quando:** abrir um `.sqlite`, navegar tabelas, ver dados e rodar SQL.

## Milestone 6 — Polimento e robustez
- [ ] Tratamento de erros/reconexão consistente; timeout de ociosidade. (RNF-04,08)
- [ ] Export CSV/JSON, copiar célula/linha. (RF-19)
- [ ] Histórico de queries. (RF-24)
- [ ] Acessibilidade/tema/teclado na webview. (RNF-07)
- [ ] CSP revisada; auditoria de "nenhum segredo em log". (RNF-03)
- [ ] Testes de integração por driver; CI multiplataforma.

## Milestone 7 — Empacotamento e release (fim do MVP)
- [ ] `vsce package` gerando `.vsix` (por plataforma só se um driver nativo for usado).
- [ ] README de marketplace, ícone, changelog, screenshots.
- [ ] Versão 0.1.0.

## Pós-MVP (backlog)
- **Redis (P1)** — driver `ioredis` (`supportsSql=false`); navegação de keys por
  `SCAN`+`MATCH` agrupadas por prefixo; visualização de valor por tipo
  (string/hash/list/set/zset/stream). (RF-10, RF-18) — design já em [05](05-modelo-de-dados-e-drivers.md#redis-ioredis).
- Console de comandos Redis. (RF-25)
- Edição de dados in-line (UPDATE/INSERT/DELETE pela grade).
- CodeMirror com autocomplete de schema.
- Mais bancos (SQL Server, Oracle, Mongo) — graças à interface de driver.
- Diagramas/relacionamentos.

## Dependências entre milestones
```
M1 → M2 → M3 ─┬→ M4
              └→ M5
M3..M5 → M6 → M7        (Redis entra depois, como item pós-MVP, reusando M3)
```
M3 (PostgreSQL) estabelece os padrões (árvore, grade, mensagens) reusados por M4–M5 e pelo
Redis quando ele entrar. Não comece M4+ antes de M3 estar estável.
