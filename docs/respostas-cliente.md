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

## 2ª rodada — questionário preenchido (dezembro/2026)
| Tema | Resposta | Aplicado |
|---|---|---|
| Terapia | R$ 97,00 visitante / R$ 77,90 membro **por sessão** (rotulada "primeira sessão"); 50 min; seg–sex 14h–21h; remarcar com 1h de antecedência | preços, 50 min, `availability_rules`, `min_notice_hours = 1` |
| Estudo bíblico | R$ 14,90 / R$ 9,90 **mensal**; sem pagar, bloqueia na hora | `billing = RECURRING`, acesso de 30 dias (renovar = liberar de novo) |
| Jornada D7 | R$ 5.997 / R$ 3.997, até 12x com juros; 2 encontros/sem de 50 min | preços, 12x, 50 min |
| D7 em grupo | R$ 97 / R$ 97; 50 min; 7 semanas; 50 vagas; início 20/12/2026 | Turma 1 (20/12–07/02, 50 vagas) + 14 encontros ter/qui 20h (a partir de 22/12) |
| Despertar Digital | R$ 4.997 / R$ 1.997, até 12x; seg–sex 14h–21h | preços, 12x |
| Membro | Quem compra só o e-book vira membro; ao terminar a mentoria **deixa de ser** membro se não tiver outro produto | `ebook.grants_membership = true`; regra "membro = acesso ativo" já cobre |
| Conteúdo | Terapia: anotações/exercícios. D7: exercícios + WhatsApp. D7 grupo: link minutos antes. Estudo: livros, devocional diário, desafio de 1 ano. Despertar: WhatsApp. Sem aulas gravadas. Plataforma: **Zoom** | já suportado; desafio de 1 ano = fase futura |
| E-book | PDF recebido; compradores do Hotmart: liberar manualmente | PDF no storage privado; liberação em Administração → Pessoas |
| Equipe | Keisy faz tudo; Jeferson também | todos `ADMIN` |
| Visual | Slogan "Despertando pra acessar uma vida equilibrada e abundante"; "Comunidade Despertar"; Instagram @domingues_filippe | slogan e Instagram no rodapé/boas-vindas |
| Pagamento | por enquanto Pix combinado no WhatsApp; sem nota fiscal; reembolso 7 dias | fluxo manual |
| Avisos | personalizar antes de enviar; avisar 3 dias antes de vencer | Administração → Avisos (com prévia); aviso automático diário |

### Dúvidas que sobraram
- **Nome do e-book:** questionário diz "Deixando de ser um crente pobre"; a capa do PDF diz "Deus não te criou para ser pobre".
- **"Comunidade Despertar"** é o novo nome do app ou só a apresentação? Hoje o app se chama "Clube Domingues".
- **Terapia "primeira sessão"** a R$ 97: as próximas sessões têm o mesmo valor?
- **Datas da Turma 1:** 20/12/2026 é domingo e o fim de ano tem 24/12 e 31/12 (terça/quinta) — manter esses encontros?
- **Link do Zoom** e links dos grupos de WhatsApp (D7 individual, Despertar Digital) ainda não informados.
- CPF/CNPJ de quem recebe e e-mail de envio (domínio) seguem pendentes.
