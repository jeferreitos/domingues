-- Catálogo inicial (espelha src/catalog/products.seed.ts). Preços só do e-book por enquanto.
INSERT INTO products (slug, name, kind, acquisition, grants_membership, includes_all_products, expiry_policy, expiry_days, default_duration_min, sort_order) VALUES
 ('terapia','Terapia','THERAPY','OPEN',true,false,'NEVER',NULL,60,1),
 ('jornada-d7','Jornada D7 (mentoria individual)','MENTORING_1ON1','GATED',true,true,'FIXED_DAYS',49,60,2),
 ('d7-grupo','D7 em grupo','MENTORING_GROUP','GATED',true,false,'FIXED_DATE',NULL,NULL,3),
 ('estudo-biblico','Grupo de estudo bíblico','STUDY_GROUP','OPEN',true,false,'NEVER',NULL,NULL,4),
 ('ebook','E-book','EBOOK','OPEN',false,false,'NEVER',NULL,NULL,5),
 ('despertar-digital','Despertar Digital','CONTENT_MENTORING','GATED',true,false,'FIXED_DAYS',56,60,6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO product_prices (product_id, audience, billing, amount_cents, max_installments)
SELECT id, 'VISITOR'::price_audience, 'ONE_TIME'::billing_type, 2990, 1 FROM products WHERE slug='ebook'
UNION ALL
SELECT id, 'MEMBER'::price_audience, 'ONE_TIME'::billing_type, 1490, 1 FROM products WHERE slug='ebook';
