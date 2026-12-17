import { pgTable, uuid, text, integer, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { users } from "./users";
import { products } from "./catalog";
import {
  entitlementStatus, entitlementSource, accessRequestStatus,
} from "./enums";

/**
 * Turma de um produto em grupo (ex.: 1ª turma do D7 em grupo, terças e quintas 20h).
 * O acesso dos alunos expira no `endsAt` da turma (FIXED_DATE). Novas turmas = novas linhas.
 */
export const cohorts = pgTable("cohorts", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id),
  name: text("name").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  capacity: integer("capacity"),
  enrollmentOpen: boolean("enrollment_open").notNull().default(true),
});

/**
 * Fonte de verdade de "quem tem o quê". Uma linha por concessão de acesso.
 * Renovação = nova linha (ou extensão de `expiresAt`, ver docs); histórico preservado.
 * O status efetivo é SEMPRE derivado de (status, expiresAt, now) — ver domain/entitlements.ts.
 */
export const entitlements = pgTable(
  "entitlements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    productId: uuid("product_id").notNull().references(() => products.id),
    status: entitlementStatus("status").notNull().default("ACTIVE"),
    source: entitlementSource("source").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull().defaultNow(),
    /** null = sem expiração. */
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    /** Créditos de sessão (terapia em pacote). null = ilimitado/não se aplica. */
    sessionsTotal: integer("sessions_total"),
    sessionsUsed: integer("sessions_used").notNull().default(0),
    cohortId: uuid("cohort_id").references(() => cohorts.id),
    orderId: uuid("order_id"), // quando source = PURCHASE
    grantedBy: uuid("granted_by").references(() => users.id), // quando MANUAL
    note: text("note"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokedReason: text("revoked_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("entitlements_user_idx").on(t.userId, t.productId),
    index("entitlements_expiry_idx").on(t.status, t.expiresAt),
  ],
);

/**
 * Fluxo dos produtos fechados: a pessoa demonstra interesse -> call/apresentação ->
 * a equipe aprova -> só então o produto fica comprável (ou é liberado direto).
 */
export const accessRequests = pgTable(
  "access_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id),
    productId: uuid("product_id").notNull().references(() => products.id),
    status: accessRequestStatus("status").notNull().default("REQUESTED"),
    message: text("message"), // o que a pessoa escreveu ao pedir
    callEventId: uuid("call_event_id"), // evento da agenda da call, se houver
    decidedBy: uuid("decided_by").references(() => users.id),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decisionNote: text("decision_note"),
    /** Janela em que a aprovação vale para comprar. null = sem limite. */
    approvalExpiresAt: timestamp("approval_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("access_requests_user_idx").on(t.userId, t.productId)],
);
