# 08 — Setup de Desenvolvimento

## Pré-requisitos

- **Node.js** — instalar versão LTS compatível com a versão de Electron do VSCode alvo.
  > ⚠️ No ambiente atual deste repositório o Node **não está instalado**. Instale antes de
  > começar a Milestone 1 (ex.: via [nodejs.org](https://nodejs.org) ou `winget install
  > OpenJS.NodeJS.LTS` no Windows). Confirme com `node --version` e `npm --version`.
- **VSCode** (para rodar a Extension Development Host com F5).
- **Git**.
- Docker (opcional, recomendado) para subir bancos de teste.

## Primeiros passos (a partir da Milestone 1)

```bash
npm install
npm run build      # bundle do host + UI da webview
# Abrir no VSCode e pressionar F5 → "Extension Development Host"
```

## Scripts npm (a criar na M1)

| Script | Faz |
|--------|-----|
| `build` | esbuild do host (`dist/extension.js`) + Vite/Vue da UI (`dist/ui/`) |
| `watch` | builds incrementais em modo dev |
| `lint` | ESLint sobre `src/` |
| `test` | testes unitários + `@vscode/test-electron` |
| `package` | `vsce package` → `.vsix` |

## Debug (`.vscode/launch.json`)

- Configuração **"Run Extension"** que compila e abre a Extension Development Host.
- Configuração para **rodar testes** de extensão.
- Breakpoints funcionam no host (Node). Para debugar a **webview**, use o devtools da
  webview (`Developer: Open Webview Developer Tools`).

## Bancos de teste (Docker Compose sugerido)

Crie um `docker-compose.dev.yml` para subir os bancos relacionais e o Redis localmente:

```yaml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: dev
      POSTGRES_DB: sample
    ports: ['5432:5432']
  mariadb:
    image: mariadb:11
    environment:
      MARIADB_ROOT_PASSWORD: dev
      MARIADB_DATABASE: sample
    ports: ['3306:3306']
  # redis só é necessário na fase pós-MVP (ver roadmap); deixe comentado até lá
  redis:
    image: redis:7
    ports: ['6379:6379']
```

```bash
docker compose -f docker-compose.dev.yml up -d
```

- **SQLite** não precisa de servidor: gere um arquivo de exemplo (`sample.sqlite`) com
  algumas tabelas para testes.
- Popular dados de exemplo com um script de seed (`scripts/seed.*`) ajuda os testes
  manuais e de integração.

## Conexões de teste

| Banco | Host | Porta | Usuário | Senha | DB/arquivo |
|-------|------|-------|---------|-------|-----------|
| PostgreSQL | localhost | 5432 | postgres | dev | sample |
| MariaDB | localhost | 3306 | root | dev | sample |
| SQLite | — | — | — | — | `./sample.sqlite` |
| Redis _(pós-MVP)_ | localhost | 6379 | — | — | db 0 |

> Senhas acima são **só para ambiente local de dev**. Mesmo assim, a extensão deve gravá-las
> na `SecretStorage` — nunca em arquivos versionados.

## Testes

- **Unitários** (Vitest ou Mocha): lógica pura — montagem de SQL paginado, `quoteIdentifier`,
  serialização de `CellValue`, parsing de statements no editor. Não exigem banco.
- **Integração** (`@vscode/test-electron`): sobem a Extension Host e exercitam drivers contra
  os bancos do Docker. Marcar para rodar quando os containers estiverem de pé.
- CI deve rodar unit em todas as plataformas; integração ao menos no Linux com os
  containers.

## Módulos nativos (se SQLite nativo for escolhido)

- Rebuild contra o ABI do Electron do VSCode (não o Node do sistema). Ver
  [04](04-stack-tecnologico.md#módulos-nativos).
- Documentar o passo de rebuild aqui quando o ADR for fechado.

## Convenções de Git

- Branches: `feat/...`, `fix/...`, `docs/...`, `chore/...`.
- Commits referenciando o requisito quando aplicável: `feat(RF-14): grade de dados`.
- Não commitar: `node_modules/`, `dist/`, `.vsix`, arquivos de banco de teste, segredos.
  Manter um `.gitignore` adequado desde a M1.

## Checklist antes de abrir PR
- [ ] `npm run build` e `npm run lint` passam.
- [ ] `npm test` passa.
- [ ] Testado manualmente na Extension Host com um banco real.
- [ ] Sem segredos em logs ou arquivos versionados.
- [ ] Docs atualizadas se o comportamento mudou.
