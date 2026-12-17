import { and, eq, inArray } from "drizzle-orm";
import {
  accessRequests, auditLog, cohorts, entitlements, notifications, products, users,
} from "@/db/schema";
import { computeExpiry, effectiveAccess } from "@/domain";
import { enrollInFutureEvents, removeFromFutureEvents } from "./groups";
import { loadShowcaseInput } from "./showcase";
import type { Db } from "./types";

export class AccessError extends Error {
  constructor(public code: "FORBIDDEN" | "NOT_FOUND" | "INVALID" | "CONFLICT", message: string) {
    super(message);
  }
}

async function requireAdmin(db: Db, actorId: string) {
  const [a] = await db.select().from(users).where(eq(users.id, actorId));
  if (!a || a.role !== "ADMIN") throw new AccessError("FORBIDDEN", "Apenas administradores");
  return a;
}

/** Equipe libera um produto manualmente (ex.: após a call). Tudo auditado. */
export async function grantEntitlementManual(
  db: Db,
  input: {
    actorId: string; userId: string; productId: string; now: Date;
    note?: string;
    /** Turma (produtos em grupo): o acesso expira no fim dela. */
    cohortId?: string;
    /** Sobrescreve a expiração padrão do produto. `null` = sem expiração. */
    expiresAt?: Date | null;
  },
) {
  await requireAdmin(db, input.actorId);
  const [product] = await db.select().from(products).where(eq(products.id, input.productId));
  if (!product) throw new AccessError("NOT_FOUND", "Produto não encontrado");
  const [target] = await db.select().from(users).where(eq(users.id, input.userId));
  if (!target) throw new AccessError("NOT_FOUND", "Pessoa não encontrada");

  const snapshot = await loadShowcaseInput(db, input.userId, input.now);
  const current = effectiveAccess(snapshot.entitlements, snapshot.products, input.userId, input.productId, input.now);
  if (current?.via === "DIRECT")
    throw new AccessError("CONFLICT", "A pessoa já tem acesso ativo a este produto");

  let expiresAt: Date | null;
  let cohortId: string | null = null;
  if (input.expiresAt !== undefined) expiresAt = input.expiresAt;
  else if (input.cohortId) {
    const [c] = await db.select().from(cohorts).where(eq(cohorts.id, input.cohortId));
    if (!c || c.productId !== product.id) throw new AccessError("INVALID", "Turma inválida para este produto");
    cohortId = c.id;
    expiresAt = c.endsAt;
  } else {
    try {
      expiresAt = computeExpiry(product, input.now);
    } catch {
      throw new AccessError("INVALID", "Este produto exige informar a turma ou a data de expiração");
    }
  }
  if (expiresAt && expiresAt <= input.now) throw new AccessError("INVALID", "Expiração no passado");

  const ent = await db.transaction(async (tx) => {
    const [ent] = await tx.insert(entitlements).values({
      userId: input.userId, productId: input.productId, source: "MANUAL", status: "ACTIVE",
      startsAt: input.now, expiresAt, cohortId, grantedBy: input.actorId, note: input.note ?? null,
    }).returning();
    await tx.insert(auditLog).values({
      actorId: input.actorId, action: "entitlement.grant", subjectType: "entitlement", subjectId: ent!.id,
      meta: { userId: input.userId, productId: input.productId, expiresAt: expiresAt?.toISOString() ?? null },
    });
    await tx.insert(notifications).values({
      userId: input.userId, kind: "ACCESS_GRANTED", productId: input.productId,
      title: "Acesso liberado", body: `Seu acesso a ${product.name} foi liberado.`,
      dedupeKey: `access-granted:${ent!.id}`,
    });
    return ent!;
  });
  // Produto em grupo: a pessoa já entra nos próximos encontros marcados.
  await enrollInFutureEvents(db, { userId: input.userId, productId: input.productId, cohortId, now: input.now });
  return ent;
}

export async function revokeEntitlement(
  db: Db, input: { actorId: string; entitlementId: string; reason: string; now: Date },
) {
  await requireAdmin(db, input.actorId);
  if (!input.reason.trim()) throw new AccessError("INVALID", "Informe o motivo da revogação");
  return db.transaction(async (tx) => {
    const [e] = await tx.select().from(entitlements).where(eq(entitlements.id, input.entitlementId));
    if (!e) throw new AccessError("NOT_FOUND", "Acesso não encontrado");
    if (e.status === "REVOKED") throw new AccessError("CONFLICT", "Acesso já revogado");
    await tx.update(entitlements)
      .set({ status: "REVOKED", revokedAt: input.now, revokedReason: input.reason })
      .where(eq(entitlements.id, e.id));
    await tx.insert(auditLog).values({
      actorId: input.actorId, action: "entitlement.revoke", subjectType: "entitlement", subjectId: e.id,
      meta: { reason: input.reason },
    });
    return e;
  }).then(async (e) => {
    await removeFromFutureEvents(db, { userId: e.userId, productId: e.productId, now: input.now });
  });
}

/** Cliente pede para entrar num produto fechado ("Quero conversar"). Idempotente. */
export async function requestAccess(
  db: Db, input: { userId: string; productId: string; message?: string },
) {
  const [product] = await db.select().from(products).where(eq(products.id, input.productId));
  if (!product || !product.active) throw new AccessError("NOT_FOUND", "Produto não encontrado");
  if (product.acquisition !== "GATED") throw new AccessError("INVALID", "Este produto é de compra direta");
  const open = await db.select().from(accessRequests).where(and(
    eq(accessRequests.userId, input.userId), eq(accessRequests.productId, input.productId),
    inArray(accessRequests.status, ["REQUESTED", "CALL_SCHEDULED"]),
  ));
  if (open[0]) return open[0];
  const [r] = await db.insert(accessRequests).values({
    userId: input.userId, productId: input.productId, message: input.message ?? null,
  }).returning();
  return r!;
}

/** Equipe aprova ou recusa. Aprovar libera o botão de pagar (ou a equipe libera direto). */
export async function decideAccessRequest(
  db: Db,
  input: {
    actorId: string; requestId: string; decision: "APPROVED" | "REJECTED";
    note?: string; approvalExpiresAt?: Date | null; now: Date;
  },
) {
  await requireAdmin(db, input.actorId);
  return db.transaction(async (tx) => {
    const [r] = await tx.select().from(accessRequests).where(eq(accessRequests.id, input.requestId));
    if (!r) throw new AccessError("NOT_FOUND", "Pedido não encontrado");
    if (r.status === "APPROVED" || r.status === "REJECTED" || r.status === "CANCELLED")
      throw new AccessError("CONFLICT", "Pedido já decidido");
    const [u] = await tx.update(accessRequests).set({
      status: input.decision, decidedBy: input.actorId, decidedAt: input.now,
      decisionNote: input.note ?? null, approvalExpiresAt: input.approvalExpiresAt ?? null,
    }).where(eq(accessRequests.id, r.id)).returning();
    await tx.insert(auditLog).values({
      actorId: input.actorId, action: `access_request.${input.decision.toLowerCase()}`,
      subjectType: "access_request", subjectId: r.id, meta: { note: input.note ?? null },
    });
    return u!;
  });
}
