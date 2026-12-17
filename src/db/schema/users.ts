import { pgTable, uuid, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { userRole } from "./enums";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** id do usuário no Supabase Auth (auth.users). */
    authUserId: uuid("auth_user_id"),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"), // E.164, usado também para WhatsApp futuramente
    document: text("document"), // CPF — exigido pelo gateway p/ Pix/cartão
    role: userRole("role").notNull().default("CLIENT"),
    /** Produto pelo qual a pessoa entrou (porta de entrada), só para analytics. */
    entryProductId: uuid("entry_product_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("users_email_uq").on(t.email),
    uniqueIndex("users_phone_uq").on(t.phone),
    uniqueIndex("users_auth_uq").on(t.authUserId),
  ],
);
