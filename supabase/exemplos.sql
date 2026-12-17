-- DADOS DE EXEMPLO para testar o layout. Tudo marcado "(exemplo)" / "Turma Exemplo" / nota 'exemplo'.
-- Para remover: rode supabase/remover-exemplos.sql

-- Preços FICTÍCIOS (o Domingues ajusta em Administração > Preços). O e-book já tem o preço real.
insert into product_prices (product_id, audience, billing, amount_cents, max_installments, valid_from)
select p.id, v.aud::price_audience, 'ONE_TIME'::billing_type, v.cents, v.parc, now()
from (values
  ('terapia','VISITOR',22000,3), ('terapia','MEMBER',18000,3),
  ('estudo-biblico','VISITOR',7900,1), ('estudo-biblico','MEMBER',4900,1),
  ('jornada-d7','VISITOR',200000,12), ('jornada-d7','MEMBER',150000,12),
  ('d7-grupo','VISITOR',120000,12), ('d7-grupo','MEMBER',90000,12),
  ('despertar-digital','VISITOR',160000,12), ('despertar-digital','MEMBER',120000,12)
) as v(slug, aud, cents, parc) join products p on p.slug = v.slug
where not exists (select 1 from product_prices x where x.product_id = p.id and x.audience = v.aud::price_audience and x.valid_until is null);

-- Conteúdo de exemplo para a conta de teste (jefersondalci@gmail.com)
with u as (select id from users where email = 'jefersondalci@gmail.com'),
 coh as (insert into cohorts (product_id, name, starts_at, ends_at, capacity)
         select id, 'Turma Exemplo', now(), now() + interval '60 days', 30 from products where slug='d7-grupo' returning id, product_id, ends_at),
 e1 as (insert into entitlements (user_id, product_id, status, source, starts_at, expires_at, note)
        select u.id, p.id, 'ACTIVE', 'MANUAL', now(), null, 'exemplo' from u, products p where p.slug='estudo-biblico'
        and not exists (select 1 from entitlements x where x.user_id=u.id and x.product_id=p.id and x.status='ACTIVE') returning 1),
 e2 as (insert into entitlements (user_id, product_id, status, source, starts_at, expires_at, cohort_id, note)
        select u.id, coh.product_id, 'ACTIVE', 'MANUAL', now(), coh.ends_at, coh.id, 'exemplo' from u, coh returning 1),
 ev as (insert into calendar_events (type, title, product_id, starts_at, ends_at, meeting_url, host_name, capacity, cohort_id)
        select t.type::event_type, t.title, p.id, t.s::timestamptz, t.s::timestamptz + interval '1 hour', 'https://meet.google.com', t.host, t.cap, null
        from (values
          ('SESSION','Sessão de terapia (exemplo)','terapia','2026-12-22T17:00:00Z',null,null::int),
          ('GROUP_MEETING','Estudo bíblico (exemplo)','estudo-biblico','2026-12-21T23:00:00Z','Domingues',null),
          ('GROUP_MEETING','Estudo bíblico com convidado (exemplo)','estudo-biblico','2026-12-24T23:00:00Z','Professor convidado (exemplo)',null),
          ('GROUP_MEETING','D7 em grupo (exemplo)','d7-grupo','2026-12-29T23:00:00Z','Domingues',30),
          ('GROUP_MEETING','D7 em grupo (exemplo)','d7-grupo','2026-12-31T23:00:00Z','Domingues',30)
        ) as t(type, title, slug, s, host, cap) join products p on p.slug=t.slug returning id, type, title),
 part as (insert into event_participants (event_id, user_id) select ev.id, u.id from ev, u where ev.type='SESSION' returning 1),
 n as (insert into session_notes (client_id, product_id, author_id, kind, visibility, body, due_at)
       select u.id, p.id, u.id, t.kind::note_kind, 'CLIENT_VISIBLE'::note_visibility, t.body, t.due::timestamptz
       from u, products p, (values
         ('NOTE','Exemplo: hoje conversamos sobre rotina de sono e limites no trabalho.',null),
         ('EXERCISE','Exemplo: anote três momentos da semana em que você sentiu ansiedade e o que fez em cada um.','2026-12-28T23:59:00-03:00')
       ) as t(kind, body, due) where p.slug='terapia' returning 1),
 c as (insert into content_items (product_id, kind, title, body, publish_at)
       select p.id, t.kind::content_kind, t.title, t.body, now() from products p, (values
         ('DEVOTIONAL','Devocional do dia (exemplo)','Um texto curto de reflexão para começar o dia com calma e propósito.'),
         ('BOOK_TIP','Indicação de livro (exemplo)','Título do livro e uma frase sobre por que vale a leitura.')
       ) as t(kind, title, body) where p.slug='estudo-biblico' returning 1)
select (select count(*) from e1) estudo, (select count(*) from e2) d7_grupo, (select count(*) from ev) eventos, (select count(*) from n) notas, (select count(*) from c) conteudos;
