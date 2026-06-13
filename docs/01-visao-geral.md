# 01 — Visão Geral

## Problema

Desenvolvedores que usam VSCode precisam alternar para ferramentas externas (DBeaver,
DataGrip, TablePlus, `psql`/`redis-cli`) para inspecionar e consultar bancos de dados.
Isso quebra o fluxo de trabalho. O DataGrip e o plugin "Database Tools" das IDEs JetBrains
resolvem isso *dentro* da IDE. Não existe, no VSCode, uma experiência equivalente que seja
leve, coesa e cubra de forma integrada os bancos que este projeto mira.

## Objetivo

Entregar uma extensão de VSCode que permita, sem sair do editor:

1. Cadastrar e gerenciar **conexões** com bancos de dados.
2. **Navegar** a estrutura de cada fonte de dados pela barra lateral.
3. **Visualizar registros** em uma grade tabular paginada.
4. **Executar consultas SQL** nos bancos relacionais e ver o resultado na mesma grade.

**Bancos no MVP:** PostgreSQL, MariaDB/MySQL e SQLite. **Redis** é objetivo do projeto, mas
fica para uma **fase pós-MVP** (ver [escopo](#escopo-o-que-está-dentro) e
[roadmap](07-roadmap.md)) — assim o MVP foca a experiência relacional ponta-a-ponta.

## Público-alvo

Desenvolvedores de software e analistas que já usam VSCode e querem inspeção/consulta de
banco no mesmo ambiente, sem ferramenta externa.

## Escopo (o que está dentro)

### MVP (relacionais: PostgreSQL, MySQL/MariaDB, SQLite)

- Gerenciamento de conexões (criar, editar, remover, testar, conectar/desconectar).
- Persistência de configuração de conexão (perfil do usuário por padrão; opcionalmente por
  workspace, opt-in); senhas sempre em `SecretStorage`.
- Árvore de navegação por metadados (bancos, esquemas, tabelas, views, colunas, índices).
- Grade de dados com paginação, ordenação por coluna e filtro simples.
- Editor de consultas SQL com execução e exibição de resultados/erros.
- Suporte multiplataforma (Windows, macOS, Linux).

### Pós-MVP planejado

- **Redis**: árvore de keys agrupadas por namespace/prefixo e visualização de valores por
  tipo (string/hash/list/set/zset/stream). Não usa SQL. Detalhes de design já estão na doc
  ([05](05-modelo-de-dados-e-drivers.md#redis-ioredis)) para implementação futura.

## Não-objetivos (o que está fora — pelo menos no MVP)

- Edição de dados in-line na grade (UPDATE/INSERT/DELETE pela UI). _Pode entrar pós-MVP._
- Modelagem visual / diagramas ER.
- Migrações de schema ou versionamento de banco.
- Importação/exportação avançada (CSV/JSON além do básico).
- Bancos não listados (Oracle, SQL Server, MongoDB, etc.).
- Autocomplete SQL com análise semântica do schema. _Pode entrar pós-MVP._
- Sincronização de conexões em nuvem / entre máquinas.

## Inspiração e diferenças em relação ao DataGrip

| Aspecto | DataGrip | Este projeto (MVP) |
|---------|----------|--------------------|
| Ambiente | IDE dedicada / plugin JetBrains | Extensão VSCode |
| Bancos | Dezenas via JDBC | PG, MySQL/MariaDB, SQLite (Redis pós-MVP) |
| Edição de dados | Sim | Não (somente leitura no MVP) |
| Console SQL | Completo, com autocomplete | Execução simples, sem autocomplete semântico |
| Refactor/diagramas | Sim | Não |

A meta não é igualar o DataGrip, e sim cobrir o caminho comum: **conectar, olhar dados,
rodar query** — bem integrado ao VSCode.

## Critérios de sucesso do MVP

- Usuário cria uma conexão PostgreSQL, expande a árvore, abre uma tabela e vê os registros
  em até poucos segundos.
- Usuário escreve `SELECT ...`, executa e vê o resultado na grade.
- O mesmo fluxo de visualização funciona para MySQL/MariaDB e SQLite.
- Senhas nunca aparecem em texto plano em disco ou logs.

> Redis não faz parte dos critérios do MVP; seu critério de sucesso (conectar, navegar
> namespaces e visualizar valores) será avaliado na fase pós-MVP correspondente.

## Glossário

- **Fonte de dados (data source):** um banco/servidor cadastrado.
- **Conexão:** sessão ativa com uma fonte de dados.
- **Driver:** módulo que implementa o acesso a um tipo específico de banco.
- **Grade (grid):** componente de UI que mostra registros em linhas/colunas.
- **Host / Extension Host:** processo Node onde a extensão roda.
- **Webview:** painel HTML isolado onde rodam a grade e o editor.
- **Metadados:** estrutura do banco (esquemas, tabelas, colunas, índices).
