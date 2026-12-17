-- Remove TUDO que foi criado por supabase/exemplos.sql (preços fictícios incluídos, exceto o do e-book).
delete from event_participants where event_id in (select id from calendar_events where title like '%(exemplo)%');
delete from calendar_events where title like '%(exemplo)%';
delete from session_notes where body like 'Exemplo:%';
delete from content_items where title like '%(exemplo)%';
delete from entitlements where note = 'exemplo';
delete from cohorts where name = 'Turma Exemplo';
-- só os preços fictícios (mesmo produto, público e valor); preços reais que a equipe cadastrar não são tocados
delete from product_prices pp using products p, (values
  ('terapia','VISITOR',22000), ('terapia','MEMBER',18000), ('estudo-biblico','VISITOR',7900), ('estudo-biblico','MEMBER',4900),
  ('jornada-d7','VISITOR',200000), ('jornada-d7','MEMBER',150000), ('d7-grupo','VISITOR',120000), ('d7-grupo','MEMBER',90000),
  ('despertar-digital','VISITOR',160000), ('despertar-digital','MEMBER',120000)
) as v(slug, aud, cents)
where pp.product_id = p.id and p.slug = v.slug and pp.audience = v.aud::price_audience and pp.amount_cents = v.cents;
