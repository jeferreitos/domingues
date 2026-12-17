import {
  pgTable, uuid, text, integer, timestamp, jsonb, uniqueIndex, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { products } from "./catalog";
import { orderStatus, paymentMethod, paymentStatus, priceAudience } from "./enums";

/** Pedido = intenção de compra de UM produto (carrinho multi-produto fica p/ depois). */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    productId: uuid("product_id").notNull().references(() => products.id),
    status: orderStatus("status").notNull().default("PENDING"),
    /** Snapshot do preço aplicado no momento da compra (auditoria). */
    audienceApplied: priceAudience("audience_applied").notNull(),
    listAmountCents: integer("list_amount_cents").notNull(),
    discountCents: integer("discount_cents").notNull().default(0),
    amountCents: integer("amount_cents").notNull(),
    couponId: uuid("coupon_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("orders_user_idx").on(t.userId)],
);

/** Uma tentativa de cobrança (um pedido pode ter várias: Pix expirou, cartão recusou...). */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id").notNull().references(() => orders.id),
    gateway: text("gateway").notNull(), // "asaas" | "mercadopago" | "stripe" ...
    gatewayRef: text("gateway_ref").notNull(), // id da cobrança no gateway
    method: paymentMethod("method").notNull(),
    status: paymentStatus("status").notNull().default("PENDING"),
    amountCents: integer("amount_cents").notNull(),
    installments: integer("installments").notNull().default(1),
    pixCopyPaste: text("pix_copy_paste"),
    pixQrCode: text("pix_qr_code"),
    pixExpiresAt: timestamp("pix_expires_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    raw: jsonb("raw").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("payments_gateway_ref_uq").on(t.gateway, t.gatewayRef)],
);

/**
 * Idempotência de webhooks: o gateway reenvia eventos. Inserir (gateway, eventId)
 * com UNIQUE antes de processar garante que um pagamento só libera acesso uma vez.
 */
export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gateway: text("gateway").notNull(),
    eventId: text("event_id").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    error: text("error"),
  },
  (t) => [uniqueIndex("webhook_events_uq").on(t.gateway, t.eventId)],
);
