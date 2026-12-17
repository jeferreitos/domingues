# Respostas do cliente (1ª rodada) e o que mudou no sistema

| # | Resposta | Decisão / mudança |
|---|---|---|
| 2 | Liberação manual: Domingues e Keisy | Dois usuários `ADMIN`; toda liberação grava `audit_log` com quem fez |
| 3 | Notificar a **agenda** (aula, call, lançamento), não vender | Novo tipo `SCHEDULE`; `UPSELL` fica desligado por padrão. Visitantes recebem só avisos de agenda/lançamento |
| 4 | Terapia sempre online, 1h | `default_duration_min = 60`; sessão com `meetingUrl` |
| 5 | Pago antecipado; falta => reagenda | `consumesCredit`: só `ATTENDED` consome; `NO_SHOW`/cancelado não |
| 6 | Sem terapia => acesso bloqueado, salvo outro produto | Já coberto: membro = acesso ativo em qualquer produto |
| 7 | D7 individual: encontros online | idem acima |
| 8 | D7 individual libera tudo e **expira junto** (7 semanas) | Novo `includes_all_products` + `effectiveAccess` (`via: INCLUDED`); expiração 49 dias |
| 9 | Anotações/exercícios no app | Nova tabela `session_notes` (visível ao cliente ou só equipe) |
| 10 | D7 grupo: terças e quintas 20:00 | Eventos recorrentes (`recurrence_group_id`); fuso America/Sao_Paulo |
| 11 | Novas turmas: indefinido | Nova tabela `cohorts`; acesso expira no fim da turma |
| 12 | Estudo bíblico: 2 aulas/semana, professores convidados, livros, devocionais, desafio 1 ano, sem viés religioso | `calendar_events.host_name`; `content_items` (DEVOTIONAL, BOOK_TIP); desafio de leitura = **fase futura** |
| 14 | E-book: só baixar | `content_items` FILE + URL assinada; sem leitor |
| 15–17 | Despertar Digital: mentoria individual, 8 semanas, 1h/semana, grupo WhatsApp, expira no fim | `FIXED_DAYS = 56`; `products.community_url` (também D7) |
| 18 | Instagram @despertar_digital01 | Registrado no seed. Link do Hotmart: integração adiada por decisão do cliente |

## Ainda em aberto
- **Preços** de todos os produtos (membro × visitante) e parcelamento
- **Estudo bíblico:** preço; é mensalidade ou compra única? Como expira?
- **Terapia:** vende sessão avulsa ou pacote? "Parar a terapia" = acabaram os créditos? (define a expiração)
- **D7 grupo:** duração do encontro, nº de semanas da 1ª turma, vagas
- **D7 individual:** duração de cada encontro
- **E-book:** o arquivo (preço definido: R$ 29,90 visitante / R$ 14,90 quem já tem produto)
- **Hotmart:** e-book já vende lá; decidido **não integrar por enquanto**. Resta combinar como os compradores atuais entram no app (P14)
- Pergunta 1 não veio nas respostas
