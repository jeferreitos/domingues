# Despertar com Domingues — Clube de Membros

Um único app onde a pessoa entra pelo produto que comprou, vê a vitrine completa
(o que não tem aparece com cadeado) e desbloqueia outros produtos pagando no app
(Pix ou cartão). Por trás, um motor de regras comum a todos os produtos.

## Documentos
- [`docs/arquitetura.md`](docs/arquitetura.md) — stack, módulos, fluxos e decisões
- [`docs/modelo-de-dados.md`](docs/modelo-de-dados.md) — entidades e regras de integridade
- [`docs/decisoes-pendentes.md`](docs/decisoes-pendentes.md) — pendências do cliente × impacto no código
- [`docs/roadmap.md`](docs/roadmap.md) — fases de entrega

## Estado atual
| Camada | Status |
|---|---|
| Modelo de dados (Drizzle/Postgres) + migração inicial | pronto (`src/db/schema`, `drizzle/`) |
| Motor de regras (preço, acesso, expiração, vitrine, agenda) | pronto, com testes (`src/domain`) |
| Catálogo-semente | estrutura pronta, preços/regras aguardando cliente |
| Regras de liberação manual, pedido de acesso e aprovação (com auditoria), testadas num Postgres em memória | pronto (`src/server`) |
| Banco no Supabase (São Paulo): tabelas, RLS, bucket, catálogo | no ar |
| App Next.js (PWA) com vitrine em modo demonstração | pronto (`npm run dev`, seletor de perfis na tela) |
| Pagamentos, Google Agenda, push, login, painel admin | próximas fases (ver roadmap) |

## Comandos
```bash
npm install
npm run dev       # app em localhost:3000 (vitrine demo)
npm test          # testes do motor de regras
npm run typecheck
npm run db:generate   # gera migração a partir do schema
```
