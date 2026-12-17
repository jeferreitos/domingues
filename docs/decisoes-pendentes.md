# Pendências do cliente × impacto no sistema

Quando as respostas chegarem, cada uma deve virar **configuração** (linha em `products`/`product_prices`)
ou, no pior caso, mudança localizada indicada abaixo. Os IDs (P1…) são pontos que o motor já
assume um padrão — **assunções em negrito** devem ser conferidas contra o questionário real.

| ID | Pergunta ao cliente | Assunção atual | Onde muda |
|---|---|---|---|
| P1 | O que define "membro" (preço de membro)? Qualquer produto ativo? Só alguns? Uma assinatura do clube? | **qualquer produto com `grants_membership`** | `isMember` + flag nos produtos |
| P2 | Preços (membro × visitante) de cada produto; parcelamento máx. | **vazio (placeholder)** | `product_prices` / `products.seed.ts` |
| P3 | Quais produtos são fechados (call) × abertos? | **D7 individual, D7 grupo e Despertar Digital fechados** | `products.acquisition` |
| P4 | Produto fechado: paga no app depois de aprovado, ou equipe libera manualmente (pago por fora)? | **os dois suportados** | fluxo `access_requests` |
| P5 | Expiração por produto (vitalício, N dias, data da turma, recorrente) | **tudo `NEVER`** | `expiry_policy/days/date` |
| P6 | Cobrança recorrente (mensalidade) existe? Quais produtos? | **só compra única** | `billing=RECURRING` + `PER_PERIOD` + webhook de renovação |
| P7 | Terapia: pacote de sessões ou sessão avulsa? Reposição/cancelamento? | **sem créditos; aviso mínimo configurável** | `entitlements.sessions_total`, `min_notice_hours` |
| P8 | Horários de atendimento por produto; duração das sessões; fuso | **vazio; UTC no motor** | `availability_rules`, `default_duration_min` |
| P9 | Grupos: nº de vagas, turmas com início/fim, encontros recorrentes | **capacidade por evento** | `calendar_events.capacity`, recorrência |
| P10 | O que é "entregue" no e-book, estudo bíblico e Despertar Digital (arquivo, área de aulas, comunidade)? | **só `content_ref`** | módulo de conteúdo (fase própria) |
| P11 | Gateway de pagamento preferido / já tem conta (Asaas, Mercado Pago, Stripe…)? | **abstração `PaymentGateway`** | adaptador |
| P12 | Nota fiscal / recibo? Reembolso e política de arrependimento (7 dias, CDC) | **não tratado** | módulo fiscal/refund |
| P13 | Publicar nas lojas (App Store/Play) ou PWA basta? | **PWA** | wrapper Capacitor + In-App Purchase |
| P14 | Clientes atuais: importar base? Como migrar quem já paga? | **não tratado** | script de import (`source=IMPORT`) |
| P15 | Notificações: quais eventos, horários permitidos, WhatsApp também? | **avisos dentro do app (sino + popup) + lembrete 24h/1h; decidido: sem WhatsApp/e-mail para avisos** | `reminderTimes`, canal extra |
| P16 | Equipe: só o Domingues ou também assistentes (permissões)? | **CLIENT/ADMIN** | papéis |
| P17 | Cupons/promoções, indicação, período de teste? | **tabela `coupons` só como placeholder** | módulo de promoções |
| P19 | Qual número de WhatsApp será o remetente (o do Domingues? um número só do app?) e quem cria a conta Meta Business | **API oficial (Meta) ou Twilio** | `.env`, templates |
| P18 | Termos de uso, política de privacidade, consentimento p/ dados sensíveis (LGPD) | **não tratado** | telas de consentimento |

## Checklist de recebimento
Ao colar as respostas: (1) preencher `products.seed.ts`; (2) revisar P1/P3/P5/P6 — são as que mais
alteram o motor; (3) atualizar esta tabela marcando o que virou decisão.

## LGPD / termos (minuta publicada)
- `/termos` e `/privacidade` são **minutas em linguagem simples**, não revisadas por advogado. Revisar antes de abrir ao público (dados de terapia são sensíveis; definir controlador/CNPJ e encarregado).
- O aceite é gravado no cadastro (`consent_at`, `legal_version` no metadata do Supabase Auth). Ao mudar os textos, altere `LEGAL_VERSION` em `src/lib/legal.ts`.
- Contas criadas antes desta mudança (Google futuro incluso) não têm aceite registrado.
