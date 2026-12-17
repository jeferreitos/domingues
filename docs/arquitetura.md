# Arquitetura

## Princípio central
**Produtos são dados, não código.** Cada produto é uma linha em `products` com
configuração (tipo, aquisição aberta/fechada, expiração, duração de sessão...).
O motor (`src/domain`) é uma biblioteca pura, sem banco nem HTTP, que responde:

- *Quanto esta pessoa paga por este produto?* → `resolvePrice`
- *Ela tem acesso agora?* → `isEntitlementActive` (sempre derivado de datas, nunca só da coluna `status`)
- *O que mostro no card (cadeado, comprar, renovar, pendente)?* → `buildShowcase`
- *Posso criar este pedido?* → `canPurchase` (revalidado no servidor)
- *Quais horários estão livres?* → `freeSlots`

Adicionar um produto novo = inserir uma linha + preços, sem mexer em regra.

## Stack proposta (decisão a confirmar)
| Peça | Escolha | Motivo |
|---|---|---|
| Linguagem | TypeScript ponta a ponta | domínio compartilhado entre API e UI |
| App | **PWA em Next.js** (App Router) | um código só p/ iOS/Android/web; Web Push funciona em PWA instalado (iOS ≥ 16.4); evita taxa de 15–30% das lojas sobre venda de serviços/conteúdo |
| Banco | PostgreSQL + Drizzle ORM | tipado, migrações em SQL versionadas, sem binário nativo |
| Auth | Magic link/OTP por e-mail (sem senha) | público não técnico; fricção mínima |
| Pagamentos | Gateway BR atrás de interface `PaymentGateway` (Asaas, Mercado Pago ou Pagar.me) | Pix + cartão + webhooks; troca sem refazer o resto |
| Agenda | Google Calendar API (OAuth único do Domingues) | espelho bidirecional via `syncToken` + `watch` |
| Push | Web Push (VAPID) | gratuito, sem terceiros |
| Jobs | Fila simples (pg-boss/cron) | expiração, lembretes, sync de agenda, expansão de broadcasts |

> Se o cliente exigir app nas lojas (App Store/Play), embrulhar a PWA com Capacitor;
> o motor e a API não mudam. **Atenção:** venda digital dentro de app nativo na iOS
> pode exigir In-App Purchase — decidir antes de publicar nas lojas (ver pendências).

## Módulos
```
src/
  domain/      motor puro (preço, acesso, vitrine, agenda) + testes
  db/schema/   tabelas Drizzle (fonte do modelo de dados)
  catalog/     catálogo-semente dos 6 produtos
  (futuro)
  payments/    interface PaymentGateway + adaptador + webhook
  calendar/    cliente Google Calendar + sync
  notifications/  Web Push + worker de lembretes/expiração/broadcast
  app/         rotas e UI (cliente + painel admin)
```

## Fluxos críticos

### 1. Compra (Pix/cartão)
1. UI chama `createOrder(productId)`.
2. Servidor roda `canPurchase` → resolve preço (membro/visitante) → grava `orders` com **snapshot do preço**.
3. Cria cobrança no gateway → grava `payments` (Pix: copia-e-cola/QR; cartão: tokenização no gateway, nunca tocamos no PAN).
4. Webhook do gateway: insere em `webhook_events` (UNIQUE gateway+eventId = **idempotência**) → marca pago → em **uma transação** cria `entitlement` com `computeExpiry` e enfileira notificação `PAYMENT_CONFIRMED`/`ACCESS_GRANTED`.
5. Pix expirado/recusado → `orders` continua PENDING; nova tentativa gera novo `payments`.

### 2. Produto fechado (call/apresentação)
`access_requests`: REQUESTED → CALL_SCHEDULED (evento `isAccessCall` na agenda) → APPROVED/REJECTED pela equipe.
APPROVED libera o botão de pagar (`GATED_APPROVED`) **ou**, se a venda for fora do app, a equipe cria `entitlement` MANUAL direto. Toda ação manual grava `audit_log`.

### 3. Agenda unificada
Tudo com hora marcada é `calendar_events` (1:1, grupo, call, bloqueio). Horários livres =
`availability_rules` − eventos − bloqueios vindos do Google. Criar/editar/cancelar no app
escreve no Google; mudanças feitas direto no Google chegam por webhook (`watch`) + `syncToken`.
O banco é a fonte para o app; `googleEventId`/`etag` resolvem conflitos.

### 4. Notificações cross-produto
`notifications` por usuário (também é o "sino" in-app), com `dedupeKey` para não duplicar.
Geradores: lembretes de evento, aviso de expiração (`expiringSoon`), pagamento, e `broadcasts`
segmentados ("tem X", "não tem Y", "só membros") — base do upsell entre produtos.

### 5. Expiração
O app **nunca** confia só em `status`: acesso vale se `now < expiresAt`. Um job diário apenas
sincroniza a coluna (`EXPIRED`) e dispara `ACCESS_EXPIRING`/`ACCESS_EXPIRED`.

## Segurança e LGPD
- Dados de saúde/terapia são **sensíveis (LGPD art. 11)**: criptografia em repouso, acesso mínimo, logs de auditoria, consentimento explícito e política de retenção.
- Refresh token do Google criptografado (AES-GCM, chave em variável de ambiente).
- Webhooks validados por assinatura + idempotência. Preço sempre recalculado no servidor.
- Papéis: `CLIENT` e `ADMIN`; ações administrativas sempre auditadas.
