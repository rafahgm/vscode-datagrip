# 02 — Requisitos

Cada requisito tem um ID estável. Use-os em commits, issues e PRs (ex.: `feat(RF-03): ...`).

> **Escopo do MVP:** PostgreSQL, MySQL/MariaDB e SQLite. Os requisitos marcados com
> **🔵 (pós-MVP)** referem-se a **Redis** e não fazem parte do MVP — estão documentados para
> implementação futura.

## Requisitos Funcionais (RF)

### Gerenciamento de conexões

- **RF-01** — O usuário pode criar uma conexão informando: tipo de banco, host, porta,
  usuário, senha, banco/esquema padrão e um rótulo. SQLite exige apenas o caminho do
  arquivo. 🔵 (pós-MVP) Redis aceita host/porta/senha/db index e, opcionalmente, URL.
- **RF-02** — O usuário pode editar uma conexão existente.
- **RF-03** — O usuário pode remover uma conexão (com confirmação).
- **RF-04** — O usuário pode **testar** a conexão antes de salvar, recebendo sucesso/erro
  com mensagem clara.
- **RF-05** — O usuário pode conectar e desconectar manualmente. O estado (conectado/
  desconectado/erro) é visível na árvore.
- **RF-06** — As senhas são guardadas na `SecretStorage`; o restante da config vive no
  setting `dbExplorer.connections` (ver [arquitetura](03-arquitetura.md#persistência)). Por
  padrão a config fica no escopo de usuário; o usuário pode, opcionalmente (opt-in), salvar
  uma conexão no escopo de **workspace** (`.vscode/settings.json`, versionável, **sem**
  senha). Conexões persistem entre sessões do VSCode.
- **RF-07** — Suporte opcional a conexão por **TLS/SSL** (PG e MySQL/MariaDB) e por
  **string de conexão/URL** como alternativa aos campos individuais.

### Navegação (barra lateral)

- **RF-08** — A extensão adiciona uma view container próprio na Activity Bar com a árvore
  de fontes de dados.
- **RF-09** — Para bancos relacionais, a árvore expande em: conexão → banco(s) → esquema(s)
  → [Tabelas, Views] → tabela → colunas / índices. (A hierarquia exata por banco está em
  [05](05-modelo-de-dados-e-drivers.md).)
- **RF-10** 🔵 (pós-MVP) — Para Redis, a árvore expande em: conexão → db index → keys
  agrupadas por prefixo (separador configurável, padrão `:`).
- **RF-11** — Carregamento de metadados é **lazy** (sob demanda ao expandir) para não
  travar com bancos grandes.
- **RF-12** — O usuário pode atualizar (refresh) um nó para recarregar metadados.
- **RF-13** — Itens da árvore têm ícones distintos por tipo (tabela, view, coluna PK,
  índice, key Redis por tipo).

### Visualização de dados

- **RF-14** — Dar duplo-clique (ou comando "Abrir dados") numa tabela/view abre uma grade
  com os registros.
- **RF-15** — A grade é **paginada** (tamanho de página configurável, padrão 100) com
  navegação anterior/próxima e indicação de offset/total quando disponível.
- **RF-16** — O usuário pode **ordenar** por coluna (gera `ORDER BY` no servidor) e aplicar
  um **filtro** simples (cláusula `WHERE` por coluna/valor).
- **RF-17** — Tipos especiais são exibidos legivelmente: `NULL` distinto de string vazia,
  JSON/JSONB formatável, datas/timestamps, bytes/BLOB truncados com indicação de tamanho.
- **RF-18** 🔵 (pós-MVP) — Para Redis, abrir uma key mostra seu valor conforme o tipo
  (string, hash, list, set, zset, stream) em visualização apropriada.
- **RF-19** — O usuário pode copiar células/linhas e exportar o resultado visível em CSV e
  JSON.

### Consultas SQL

- **RF-20** — Para bancos relacionais, o usuário pode abrir um **editor de consulta**
  associado a uma conexão e executar SQL.
- **RF-21** — O resultado de um `SELECT` aparece na grade; comandos sem result set mostram
  linhas afetadas e tempo de execução.
- **RF-22** — Erros de SQL são exibidos com mensagem do servidor, sem derrubar a extensão.
- **RF-23** — O usuário pode executar **a seleção** atual ou a **instrução sob o cursor**
  (split por `;`), não necessariamente o arquivo inteiro.
- **RF-24** — Histórico das últimas N consultas por conexão é acessível.
- **RF-25** 🔵 (pós-MVP) — Redis: em vez de SQL, um console aceita comandos Redis (ex.:
  `GET`, `HGETALL`). _(Fase posterior à navegação/visualização de Redis; ver roadmap.)_

## Requisitos Não-Funcionais (RNF)

- **RNF-01 — Desempenho:** expandir um nó ou abrir uma página de dados responde em < 2s em
  condições normais de rede/local. A grade deve virtualizar linhas para suportar páginas
  grandes sem travar a UI.
- **RNF-02 — Responsividade da UI:** nenhuma operação de banco bloqueia a thread de UI do
  VSCode; tudo roda assíncrono no host.
- **RNF-03 — Segurança:** senhas só na `SecretStorage`; conexões TLS suportadas; queries
  parametrizadas; identificadores escapados; segredos nunca logados.
- **RNF-04 — Robustez:** falha de um driver/conexão não derruba a extensão; reconexão e
  mensagens de erro claras.
- **RNF-05 — Portabilidade:** funciona em Windows, macOS e Linux; módulos nativos (se
  houver) precisam ter binários para as três plataformas (ver
  [04](04-stack-tecnologico.md#módulos-nativos)).
- **RNF-06 — Manutenibilidade:** novo banco se adiciona implementando a interface de driver
  sem tocar na UI; cobertura de testes na lógica de drivers e paginação.
- **RNF-07 — Acessibilidade/Tema:** a webview respeita o tema do VSCode (claro/escuro/alto
  contraste) e é navegável por teclado.
- **RNF-08 — Footprint:** conexões ociosas podem ser fechadas; pool de conexões limitado e
  configurável.

## Critérios de aceite do MVP

O MVP é aceito quando os requisitos RF-01..RF-24 **que não são marcados 🔵 (pós-MVP)** estão
implementados para os **três bancos relacionais** (PostgreSQL, MySQL/MariaDB, SQLite) no que
se aplica, e todos os RNF são satisfeitos nos fluxos principais. Os requisitos de Redis
(RF-10, RF-18, RF-25) e a edição de dados ficam para fases pós-MVP. A
lista de verificação detalhada está em [07 — Roadmap](07-roadmap.md).
