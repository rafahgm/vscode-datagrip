# Guia para agentes de IA

Este arquivo orienta agentes (Claude Code e outros) que trabalham neste repositório.
Leia-o por completo antes de gerar código.

## O que é o projeto

Extensão do VSCode que replica, dentro do editor, a experiência do plugin de banco de
dados do DataGrip/JetBrains: árvore de conexões na barra lateral, visualização de
registros em grade e execução de SQL. Bancos-alvo: **PostgreSQL, MariaDB/MySQL, SQLite e
Redis**. Detalhes completos em [`docs/`](docs/).

## Regras de ouro

1. **Não invente decisões já tomadas.** A stack e a arquitetura estão fixadas em
   [`docs/04-stack-tecnologico.md`](docs/04-stack-tecnologico.md) e
   [`docs/03-arquitetura.md`](docs/03-arquitetura.md). Se precisar divergir, registre o
   motivo num ADR (ver abaixo) antes de codar.
2. **Siga a interface de driver comum.** Todo banco novo implementa o contrato em
   [`docs/05-modelo-de-dados-e-drivers.md`](docs/05-modelo-de-dados-e-drivers.md). Nunca
   acople a UI a um driver específico.
3. **Segredos nunca em texto plano.** Senhas vão para a `SecretStorage` do VSCode, nunca
   em `settings.json`, nunca em logs, nunca commitados.
4. **Webview é sandbox.** O código da grade/editor roda isolado e só fala com o host por
   `postMessage`. Nenhum driver de banco roda dentro da webview.
5. **SQL parametrizado.** Toda query gerada pela extensão (paginação, preview de tabela)
   usa parâmetros, nunca concatenação de strings. Identificadores (nomes de tabela/coluna)
   são escapados pela função de quoting do driver.

## Convenções de código

- **Linguagem:** TypeScript estrito (`strict: true`). Sem `any` implícito. UI do webview em
  **Vue 3** (`<script setup lang="ts">`), build com **Vite**; grade com **TanStack Table +
  Virtual**. Host em TypeScript puro (sem framework).
- **Estilo:** ESLint via [`@antfu/eslint-config`](https://github.com/antfu/eslint-config) —
  inclui formatação (regras stylistic), **sem Prettier**. Rode `npm run lint` antes de
  finalizar; `npm run lint:fix` aplica correções/formatação automáticas.
- **Nomes:** arquivos em `kebab-case.ts`; classes/tipos em `PascalCase`; funções/variáveis
  em `camelCase`.
- **Imports:** caminhos relativos dentro de `src/`; sem imports de `dist/`.
- **Async:** prefira `async/await`; sempre trate erros de conexão e os reporte ao usuário
  via `window.showErrorMessage` ou no painel de resultados — nunca engula exceções.
- **Comentários:** escreva no mesmo idioma e densidade do código ao redor. Não comente o
  óbvio.

## Estrutura de pastas alvo (criada na Milestone 1)

```
src/
  extension.ts            # ativação, registro de comandos e providers
  drivers/                # implementações por banco + interface comum
    driver.ts             # interface DatabaseDriver e tipos compartilhados
    postgres/
    mysql/
    sqlite/
    redis/
  connections/            # ConnectionManager, modelo e persistência (+ SecretStorage)
  tree/                   # TreeDataProvider(s) da barra lateral
  webview/                # ponte host<->webview (mensagens, serialização)
  ui/                     # app Vue 3 do webview (grade TanStack, editor SQL) — build Vite separado
  commands/               # handlers de comandos
  util/
test/                     # testes unitários e de integração
docs/                     # documentação (já existe)
media/                    # ícones e assets estáticos
```

## Comandos (a serem criados na Milestone 1)

| Comando | Função |
|---------|--------|
| `npm install` | Instala dependências |
| `npm run build` | Bundle do host (esbuild) + build da UI do webview |
| `npm run watch` | Build incremental em modo dev |
| `npm run lint` | ESLint |
| `npm test` | Testes unitários + de integração |
| `F5` no VSCode | Abre a Extension Development Host para testar manualmente |

Scripts adicionais: `npm run lint:fix` (corrige/formata), `npm run type-check`,
`npm run test:integration` (Extension Host). Detalhes em
[`docs/08-setup-desenvolvimento.md`](docs/08-setup-desenvolvimento.md).

## Definição de pronto (Definition of Done)

Uma tarefa só está concluída quando:

- [ ] Compila sem erros (`npm run build`) e passa no lint.
- [ ] Tem testes para a lógica nova (driver, parsing, paginação) e eles passam.
- [ ] Funciona na Extension Development Host com pelo menos um banco real (ver bancos de
      teste em [`docs/08-setup-desenvolvimento.md`](docs/08-setup-desenvolvimento.md)).
- [ ] Não vaza segredos em logs nem em arquivos versionados.
- [ ] Documentação afetada foi atualizada.

## Commits

Ao commitar:

1. **Agrupe as alterações de forma lógica.** Cada commit tem um propósito único e coeso —
   não misture, no mesmo commit, refator, feature, testes e documentação que não pertencem
   juntos. Faça commits pequenos e revisáveis. Se necessário, use staging por caminho
   (`git add <arquivos>`) para separar grupos.
2. **Siga o padrão [Conventional Commits](https://www.conventionalcommits.org):**
   `<tipo>(<escopo opcional>): <descrição>`.
   - Tipos: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
     `chore`, `revert`.
   - Descrição em **português (pt-BR)**, no imperativo, minúscula e sem ponto final
     (ex.: `feat(tree): adiciona árvore de conexões`).
   - Use o corpo para o "porquê" e para referenciar requisitos (ex.: `RF-14`) ou ADRs.
   - Mudanças incompatíveis: `feat!:` ou rodapé `BREAKING CHANGE:`.
3. **Só faça commit ou push quando solicitado** pelo usuário.

## ADRs (Architecture Decision Records)

Decisões arquiteturais relevantes ou divergências da doc devem virar um arquivo em
`docs/adr/NNNN-titulo.md` com: contexto, decisão, alternativas e consequências. Numere
sequencialmente.

## Idioma

Documentação e mensagens ao usuário em **português (pt-BR)**. Identificadores de código e
mensagens de log em **inglês**.
