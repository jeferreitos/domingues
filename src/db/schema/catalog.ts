import {
  pgTable, uuid, text, integer, boolean, timestamp, jsonb, uniqueIndex, index,
} from "drizzle-orm/pg-core";
import {
  productKind, acquisitionMode, expiryPolicy, priceAudience, billingType,
} from "./enums";

/**
 * Um produto da vitrine. TODO comportamento específico vem de configuração aqui
 * (não de `if (slug === ...)` no código): é isso que torna o motor "comum a todos".
 */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(), // ex.: "jornada-d7"
    name: text("name").notNull(),
    tagline: text("tagline"),
    description: text("description"),
    coverUrl: text("cover_url"),
    kind: productKind("kind").notNull(),
    acquisition: acquisitionMode("acquisition").notNull().default("OPEN"),

    /** Ter este produto ativo dá acesso a TODOS os outros (ex.: Jornada D7 individual). */
    includesAllProducts: boolean("includes_all_products").notNull().default(false),
    /** Link do grupo de WhatsApp de acompanhamento (D7, Despertar Digital). */
    communityUrl: text("community_url"),

    /** Ter este produto ativo conta como "ser membro" (preço de membro nos demais). */
    grantsMembership: boolean("grants_membership").notNull().default(true),

    expiryPolicy: expiryPolicy("expiry_policy").notNull().default("NEVER"),
    expiryDays: integer("expiry_days"), // FIXED_DAYS
    expiryDate: timestamp("expiry_date", { withTimezone: true }), // FIXED_DATE
    /** Avisar N dias antes de expirar (notificação ACCESS_EXPIRING). */
    expiryWarningDays: integer("expiry_warning_days").default(7),

    /** Para produtos com agenda: duração padrão de cada encontro, em minutos. */
    defaultDurationMin: integer("default_duration_min"),
    /** Para sessões 1:1: antecedência mínima para (re)agendar/cancelar, em horas. */
    minNoticeHours: integer("min_notice_hours"),

    /** Quando a pessoa tem o produto, para onde o app leva (rota/URL de conteúdo). */
    contentRef: text("content_ref"),

    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    /** Campo livre para regras que ainda não viraram coluna. */
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("products_slug_uq").on(t.slug)],
);

/**
 * Preço por público. Um produto tem no máximo um preço vigente por (audience, billing).
 * `priceCents = null` => "sob consulta"/ainda não definido (ex.: fechados por call).
 */
export const productPrices = pgTable(
  "product_prices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id").notNull().references(() => products.id),
    audience: priceAudience("audience").notNull(),
    billing: billingType("billing").notNull().default("ONE_TIME"),
    /** Para RECURRING: período em meses (1 = mensal). */
    intervalMonths: integer("interval_months"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("BRL"),
    maxInstallments: integer("max_installments").notNull().default(1),
    validFrom: timestamp("valid_from", { withTimezone: true }).notNull().defaultNow(),
    validUntil: timestamp("valid_until", { withTimezone: true }),
  },
  (t) => [index("product_prices_product_idx").on(t.productId, t.audience)],
);

/** Cupons — placeholder para quando o cliente definir se haverá promoções. */
export const coupons = pgTable("coupons", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  percentOff: integer("percent_off"),
  amountOffCents: integer("amount_off_cents"),
  productId: uuid("product_id").references(() => products.id), // null = qualquer
  maxRedemptions: integer("max_redemptions"),
  redeemed: integer("redeemed").notNull().default(0),
  validUntil: timestamp("valid_until", { withTimezone: true }),
});
