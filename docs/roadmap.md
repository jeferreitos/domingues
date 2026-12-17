# Roadmap

**Fase 0 — Fundação (feita)** modelo de dados, motor de regras testado, docs.

**Fase 1 — Núcleo (independe de respostas)**
- App Next.js (PWA), auth por magic link, layout, vitrine com estados do `buildShowcase`
- Painel admin: produtos, preços, liberação/revogação manual (com auditoria)
- Seed do catálogo + banco local (docker-compose)

**Fase 2 — Dinheiro** interface `PaymentGateway`, Pix + cartão, webhook idempotente, entitlement automático, e-mail de recibo.

**Fase 3 — Agenda** OAuth Google, sync bidirecional, slots livres, agendar/cancelar sessões, grupos e calls de liberação.

**Fase 4 — Engajamento** Web Push, lembretes, aviso de expiração, broadcasts segmentados e upsell cross-produto.

**Fase 5 — Conteúdo e lojas** área de conteúdo (e-book/aulas), migração de clientes atuais, wrapper de lojas se necessário.
