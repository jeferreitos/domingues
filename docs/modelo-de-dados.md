# Modelo de dados

Fonte: `src/db/schema/*.ts`. Migração gerada em `drizzle/`.

```
users ──< entitlements >── products ──< product_prices
  │            │                │
  │            └── orders ──< payments        products ──< availability_rules
  │                                           products ──< calendar_events ──< event_participants >── users
  ├──< access_requests >── products           google_calendar_connection (1 linha)
  ├──< push_subscriptions
  └──< notifications        broadcasts · coupons · webhook_events · audit_log
```

## Entidades-chave
| Tabela | Papel | Regras |
|---|---|---|
| `products` | vitrine + configuração de comportamento | `acquisition` OPEN/GATED; `expiry_policy`; `grants_membership` |
| `product_prices` | preço por público (MEMBER/VISITOR), com vigência | histórico preservado; pedido guarda snapshot |
| `entitlements` | **quem tem o quê e até quando** | status efetivo derivado de datas; renovação gera nova linha |
| `access_requests` | funil dos produtos fechados | só `APPROVED` (e não vencida) libera compra |
| `orders` / `payments` | intenção de compra / tentativas de cobrança | 1 pedido → N tentativas; `UNIQUE(gateway, gateway_ref)` |
| `webhook_events` | idempotência de webhooks | `UNIQUE(gateway, event_id)` |
| `calendar_events` | agenda unificada | espelho do Google via `google_event_id` |
| `notifications` | fila + histórico + sino in-app | `UNIQUE(user, dedupe_key)` |

## Definição de "membro" (assumida, a confirmar)
Membro = ter ao menos **um acesso ativo** a um produto com `grants_membership = true`.
Isso é configurável por produto; se o cliente definir outra regra (ex.: só quem está em
terapia/mentoria, ou uma assinatura própria do clube), muda só a função `isMember`.

## Convenções
- Valores monetários em **centavos** (inteiro). Datas em UTC (`timestamptz`); exibição em America/Sao_Paulo.
- Nada é apagado de verdade em dados financeiros/acesso: revoga-se com motivo.
