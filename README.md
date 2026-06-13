# VSCode DB Explorer

Uma extensão para o Visual Studio Code que oferece, dentro do editor, uma experiência
semelhante ao **plugin Database Tools do DataGrip / JetBrains**: explorar conexões de
banco de dados na barra lateral, navegar por esquemas e tabelas, visualizar registros em
formato de grade (tabela) e executar consultas SQL.

> Nome de trabalho do projeto. Pode ser renomeado antes do primeiro release.

## O que a extensão faz

- **Barra lateral de conexões**: árvore navegável com servidores → bancos → esquemas →
  tabelas/views → colunas.
- **Bancos suportados**:
  - **MVP:** PostgreSQL, MariaDB / MySQL, SQLite
  - **Pós-MVP (planejado):** Redis (key/value, não relacional — sem SQL)
- **Visualização de dados em grade**: abrir uma tabela mostra seus registros em uma grade
  paginada, com ordenação e filtro.
- **Editor de consultas SQL**: para os bancos relacionais, executar consultas arbitrárias
  e ver o resultado na mesma grade.

## Para agentes de IA

Este repositório foi documentado para ser iniciado por agentes de IA. **Leia primeiro:**

1. [`CLAUDE.md`](CLAUDE.md) — convenções, comandos e regras de trabalho.
2. [`docs/01-visao-geral.md`](docs/01-visao-geral.md) — escopo e objetivos.
3. [`docs/03-arquitetura.md`](docs/03-arquitetura.md) — como o sistema é estruturado.
4. [`docs/07-roadmap.md`](docs/07-roadmap.md) — em que ordem construir.

## Índice da documentação

| Documento | Conteúdo |
|-----------|----------|
| [01 — Visão Geral](docs/01-visao-geral.md) | Problema, objetivos, escopo, não-objetivos, glossário |
| [02 — Requisitos](docs/02-requisitos.md) | Requisitos funcionais e não-funcionais, critérios de aceite |
| [03 — Arquitetura](docs/03-arquitetura.md) | Camadas, fluxo de dados, processos, segurança |
| [04 — Stack Tecnológico](docs/04-stack-tecnologico.md) | Linguagem, libs, drivers, build, testes |
| [05 — Modelo de Dados e Drivers](docs/05-modelo-de-dados-e-drivers.md) | Interface comum de driver, modelos, por banco |
| [06 — UI/UX](docs/06-ui-ux.md) | TreeView, webview da grade, editor de query, comandos |
| [07 — Roadmap](docs/07-roadmap.md) | Fases, milestones e ordem de implementação |
| [08 — Setup de Desenvolvimento](docs/08-setup-desenvolvimento.md) | Ambiente, scripts, debug, bancos de teste |

## Status

✅ **Milestone 1 — Scaffolding concluída.** A extensão ativa, aparece na Activity Bar com a
view "Conexões" (vazia, com botão "Nova conexão"), e build/lint/testes funcionam. Próximo
passo: **Milestone 2 — Conexões + interface de driver** (ver
[`docs/07-roadmap.md`](docs/07-roadmap.md)).

### Como rodar

```bash
npm install
npm run build          # host (esbuild) + UI (Vite)
npm run lint           # ESLint
npm test               # testes unitários (Vitest)
npm run test:integration  # testes na Extension Host (baixa o VSCode de teste)
# F5 no VSCode → "Run Extension" abre a Extension Development Host
```
