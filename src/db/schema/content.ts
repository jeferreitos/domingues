import { pgTable, uuid, text, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./users";
import { products } from "./catalog";
import { contentKind, noteKind, noteVisibility } from "./enums";

/**
 * Conteúdo entregue por produto: arquivo do e-book, devocionais e indicações de
 * livros do estudo bíblico, etc. Arquivos ficam em storage privado; o app entrega
 * por URL assinada e curta, só a quem tem acesso ativo.
 */
export const contentItems = pgTable(
  "content_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id").notNull().references(() => products.id),
    kind: contentKind("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    url: text("url"),
    storageKey: text("storage_key"), // FILE
    publishAt: timestamp("publish_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("content_items_product_idx").on(t.productId, t.publishAt)],
);

/**
 * Anotações e exercícios de acompanhamento (terapia e mentorias). DADOS SENSÍVEIS (LGPD):
 * `STAFF_ONLY` nunca é exposto à pessoa; `CLIENT_VISIBLE` aparece no app.
 */
export const sessionNotes = pgTable(
  "session_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clientId: uuid("client_id").notNull().references(() => users.id),
    productId: uuid("product_id").notNull().references(() => products.id),
    eventId: uuid("event_id"), // sessão a que se refere, se houver
    authorId: uuid("author_id").notNull().references(() => users.id),
    kind: noteKind("kind").notNull().default("NOTE"),
    visibility: noteVisibility("visibility").notNull().default("CLIENT_VISIBLE"),
    body: text("body").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }), // exercícios
    clientResponse: text("client_response"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("session_notes_client_idx").on(t.clientId, t.productId)],
);

/** Registro de cada download (quem, quando) — suporte e rastreio de vazamento. */
export const contentDownloads = pgTable(
  "content_downloads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    contentId: uuid("content_id").notNull().references(() => contentItems.id),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    ip: text("ip"),
  },
  (t) => [index("content_downloads_idx").on(t.userId, t.contentId)],
);

/**
 * Compras feitas FORA do app (hoje: Hotmart). O webhook grava aqui; quando existe um
 * usuário com o mesmo e-mail, vira `entitlement` (source IMPORT) e `claimedUserId` é preenchido.
 * Quem comprou no Hotmart e ainda não tem conta recebe o acesso ao criar a conta com o mesmo e-mail.
 */
export const externalPurchases = pgTable(
  "external_purchases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: text("provider").notNull(), // "hotmart"
    transactionId: text("transaction_id").notNull(),
    buyerEmail: text("buyer_email").notNull(),
    buyerName: text("buyer_name"),
    productId: uuid("product_id").references(() => products.id),
    externalProductRef: text("external_product_ref"),
    status: text("status").notNull(), // approved | refunded | chargeback ...
    claimedUserId: uuid("claimed_user_id").references(() => users.id),
    purchasedAt: timestamp("purchased_at", { withTimezone: true }).notNull(),
    raw: text("raw"),
  },
  (t) => [uniqueIndex("external_purchases_uq").on(t.provider, t.transactionId)],
);
