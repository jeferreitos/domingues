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

## Stack (decidida: Supabase + Vercel, por familiaridade do desenvolvedor)
| Peça | Escolha | Observações |
|---|---|---|
| App/API | **Next.js (PWA) na Vercel** | rotas de API = Route Handlers; webhooks de pagamento e Google caem aqui |
| Banco | **Supabase Postgres** + Drizzle | app usa o *pooler* (6543, `prepare:false`); migrações pela conexão direta (5432). Tabelas com **RLS ligado e sem policy** (negar tudo): o navegador nunca lê o banco direto, só o servidor com a service key |
| Login | **Supabase Auth**, link enviado por **WhatsApp** | ver abaixo |
| Arquivos (e-book) | **Supabase Storage** (bucket privado) | download por URL assinada curta, depois de conferir o acesso |
| Jobs (expiração, lembretes, broadcast, sync Google) | **Vercel Cron** → rotas protegidas por `CRON_SECRET` | sem servidor sempre ligado; jobs idempotentes e curtos |
| Pagamentos | Gateway BR atrás de interface `PaymentGateway` | Pix + cartão; webhook idempotente |
| Agenda | Google Calendar API | OAuth único do Domingues |
| Push | Web Push (VAPID) | PWA instalado; iOS ≥ 16.4 |

### Avisos (decisão do cliente: tudo dentro do app)
Sino com contador + popup para o aviso mais novo, alimentados por `notifications` (`src/server/notifications.ts`).
Foco: agenda (aula, call, lançamento). Sem WhatsApp e sem e-mail para avisos. Web Push (aviso com o app fechado) fica
como **opcional futuro**: sem ele, a pessoa só vê os avisos ao abrir o app.

### (Substituído) Login com link por WhatsApp — ver decisão de login abaixo
1. Pessoa informa o celular → servidor acha/cria o usuário (celular é único).
2. Servidor pede ao Supabase Auth um link de login (`auth.admin.generateLink`, tipo magic link, sem enviar e-mail) e o **envia por WhatsApp**.
3. Pessoa toca no link → sessão aberta (cookie) → vitrine.
- O e-mail passa a ser opcional no cadastro (para o Supabase usamos um e-mail técnico interno quando faltar).
- **Provedor de WhatsApp (decidir):** *API oficial da Meta (Cloud API)* ou *Twilio*. Mensagem iniciada por nós exige **template aprovado** (categoria "autenticação") e custa centavos por envio. Soluções não oficiais (Z-API, Evolution) são mais baratas e fáceis, mas **correm risco de banimento do número** — não recomendo para algo que é a porta de entrada do app.
- **Plano B embutido:** link por e-mail continua disponível se o WhatsApp falhar.
- Os mesmos envios servem depois para avisos de agenda (aula, call, lançamento) — exigem templates aprovados e consentimento (opt-in) da pessoa.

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
