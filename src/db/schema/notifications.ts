import {
  pgTable, uuid, text, timestamp, jsonb, boolean, uniqueIndex, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { products } from "./catalog";
import { notificationKind } from "./enums";

/** Um dispositivo/navegador inscrito em Web Push (PWA) — ou token FCM/APNs no futuro. */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("push_endpoint_uq").on(t.endpoint)],
);

/**
 * Fila/histórico de notificações por usuário (também alimenta o "sino" dentro do app).
 * `dedupeKey` evita enviar o mesmo lembrete duas vezes (ex.: "reminder:<eventId>:24h").
 */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    kind: notificationKind("kind").notNull(),
    productId: uuid("product_id").references(() => products.id),
    title: text("title").notNull(),
    body: text("body").notNull(),
    url: text("url"), // deep link dentro do app
    dedupeKey: text("dedupe_key"),
    sendAt: timestamp("send_at", { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("notifications_dedupe_uq").on(t.userId, t.dedupeKey),
    index("notifications_due_idx").on(t.sentAt, t.sendAt),
  ],
);

/**
 * Comunicado da equipe segmentado: "todos", "quem tem produto X", "quem NÃO tem Y".
 * O worker expande o segmento em linhas de `notifications` no momento do envio.
 */
export const broadcasts = pgTable("broadcasts", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  url: text("url"),
  segment: jsonb("segment")
    .$type<{ hasProductIds?: string[]; lacksProductIds?: string[]; membersOnly?: boolean }>()
    .notNull()
    .default({}),
  sendAt: timestamp("send_at", { withTimezone: true }).notNull().defaultNow(),
  expanded: boolean("expanded").notNull().default(false),
  createdBy: uuid("created_by").references(() => users.id),
});

/** Auditoria de ações sensíveis (liberação manual, revogação, reembolso...). */
export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id),
  action: text("action").notNull(), // "entitlement.grant", "entitlement.revoke", ...
  subjectType: text("subject_type").notNull(),
  subjectId: text("subject_id").notNull(),
  meta: jsonb("meta").$type<Record<string, unknown>>(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});
