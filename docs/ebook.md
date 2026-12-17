# E-book — entrega e venda

**Decisão:** vender e entregar pelo app; o Hotmart continua como canal extra de venda.

## Entrega (app)
1. Pagamento confirmado → `entitlement` do produto `ebook` (vitalício).
2. Botão "Baixar" → servidor reconfere o acesso (`effectiveAccess`; quem tem a Jornada D7 também baixa) → gera token de 5 min (`src/delivery/signedUrl.ts`) → rota valida o token **e** o acesso → entrega o arquivo do storage privado → grava `content_downloads`.
3. PDF personalizado por comprador com marca discreta (`watermarkText`) — aplicar com `pdf-lib` quando o arquivo chegar. Arquivo-mestre fica em storage privado, **nunca no git**.

## Hotmart (vendas que já existem)
- Webhook do Hotmart (compra aprovada / reembolso / chargeback) → `external_purchases` (idempotente por `provider+transaction_id`).
- Se há usuário com o mesmo e-mail: cria `entitlement` (source `IMPORT`) e marca `claimed_user_id`. Se não, o acesso é concedido quando a pessoa criar conta com aquele e-mail.
- Reembolso/chargeback no Hotmart → revoga o `entitlement`.
- Pendente: confirmar com o cliente se manterá a venda no Hotmart e o produto/ID correspondente; token de webhook (hottok) do Hotmart.

## Pendências
- O arquivo PDF e o preço (membro × visitante).
- Nota fiscal/reembolso no app (hoje o Hotmart cuida) — P12.
