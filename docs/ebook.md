# E-book — entrega e venda

**Decisão:** vender e entregar só pelo app. Integração com o Hotmart **adiada** por decisão do cliente.

## Entrega
1. Pagamento confirmado → `entitlement` do produto `ebook` (vitalício).
2. Botão "Baixar" → servidor reconfere o acesso (`effectiveAccess`; quem tem a Jornada D7 também baixa) → gera token de 5 min (`src/delivery/signedUrl.ts`) → rota valida o token **e** o acesso → entrega o arquivo do storage privado → grava `content_downloads`.
3. PDF personalizado por comprador com marca discreta (`watermarkText`) — aplicar com `pdf-lib` quando o arquivo chegar. Arquivo-mestre fica em storage privado, **nunca no git**.

## Quem já comprou no Hotmart
Fora do escopo por enquanto. Se voltar a ser necessário, o caminho é: webhook do Hotmart → liberar `entitlement` com `source = IMPORT` para o e-mail do comprador (o enum já existe). Não há tabela nem código para isso hoje.
Pendência a combinar com o cliente: como esses compradores atuais terão acesso ao app (ver P14).

## Pendências
- O arquivo PDF e o preço (membro × visitante).
- Nota fiscal/reembolso no app — P12.
