import { and, asc, desc, eq, ilike, inArray, isNull, or } from "drizzle-orm";
import {
  accessRequests, auditLog, cohorts, entitlements, productPrices, products, sessionNotes, users,
} from "@/db/schema";
import { isEntitlementActive } from "@/domain";
import { AccessError } from "./access";
import type { Db } from "./types";

async function requireAdmin(db: Db, actorId: string) {
  const [a] = await db.select().from(users).where(eq(users.id, actorId));
  if (!a || a.role !== "ADMIN") throw new AccessError("FORBIDDEN", "Apenas administradores");
  return a;
}

/** Pedidos de acesso (produtos fechados), mais novos primeiro. */
export async function listAccessRequests(db: Db, opts: { onlyOpen?: boolean } = {}) {
  const rows = await db
    .select({ r: accessRequests, user: users, product: products })
    .from(accessRequests)
    .innerJoin(users, eq(users.id, accessRequests.userId))
    .innerJoin(products, eq(products.id, accessRequests.productId))
    .where(opts.onlyOpen ? inArray(accessRequests.status, ["REQUESTED", "CALL_SCHEDULED"]) : undefined)
    .orderBy(desc(accessRequests.createdAt))
    .limit(200);
  return rows;
}

/** Pessoas com seus acessos ativos. `q` filtra por nome, e-mail ou celular. */
export async function listPeople(db: Db, now: Date, q?: string) {
  const term = q?.trim();
  const people = await db.select().from(users)
    .where(and(isNull(users.deletedAt), term
      ? or(ilike(users.name, `%${term}%`), ilike(users.email, `%${term}%`), ilike(users.phone, `%${term}%`))
      : undefined))
    .orderBy(asc(users.name)).limit(100);
  if (people.length === 0) return [];
  const ents = await db.select({ e: entitlements, product: products })
    .from(entitlements).innerJoin(products, eq(products.id, entitlements.productId))
    .where(inArray(entitlements.userId, people.map((p) => p.id)));
  const ex = await db.select({ n: sessionNotes, product: products }).from(sessionNotes)
    .innerJoin(products, eq(products.id, sessionNotes.productId))
    .where(and(inArray(sessionNotes.clientId, people.map((p) => p.id)), eq(sessionNotes.kind, "EXERCISE")))
    .orderBy(desc(sessionNotes.createdAt));
  return people.map((u) => ({
    user: u,
    exercises: ex.filter((x) => x.n.clientId === u.id).slice(0, 5).map((x) => ({
      id: x.n.id, productName: x.product.name, body: x.n.body, dueAt: x.n.dueAt,
      response: x.n.clientResponse, answeredAt: x.n.completedAt, visible: x.n.visibility === "CLIENT_VISIBLE",
    })),
    active: ents
      .filter((x) => x.e.userId === u.id && isEntitlementActive({
        id: x.e.id, userId: x.e.userId, productId: x.e.productId, status: x.e.status,
        startsAt: x.e.startsAt, expiresAt: x.e.expiresAt,
      }, now))
      .map((x) => ({ id: x.e.id, productName: x.product.name, expiresAt: x.e.expiresAt, source: x.e.source })),
  }));
}

/** Preços vigentes de cada produto (centavos), para a tela de edição. */
export async function listPrices(db: Db, now: Date) {
  const prods = await db.select().from(products).orderBy(asc(products.sortOrder));
  const prices = await db.select().from(productPrices);
  const cur = (pid: string, aud: "MEMBER" | "VISITOR") =>
    prices.filter((p) => p.productId === pid && p.audience === aud && p.validFrom <= now && (!p.validUntil || p.validUntil > now))
      .sort((a, b) => b.validFrom.getTime() - a.validFrom.getTime())[0];
  return prods.map((p) => ({
    product: p,
    visitorCents: cur(p.id, "VISITOR")?.amountCents ?? null,
    memberCents: cur(p.id, "MEMBER")?.amountCents ?? null,
  }));
}

/**
 * Define o preço vigente. Guarda histórico (fecha o anterior, abre um novo).
 * `amountCents = null` retira o preço (produto volta a "Em breve").
 */
export async function setPrice(
  db: Db,
  input: { actorId: string; productId: string; audience: "MEMBER" | "VISITOR"; amountCents: number | null; now: Date },
) {
  await requireAdmin(db, input.actorId);
  if (input.amountCents !== null && (!Number.isInteger(input.amountCents) || input.amountCents <= 0))
    throw new AccessError("INVALID", "Preço inválido");
  const [p] = await db.select().from(products).where(eq(products.id, input.productId));
  if (!p) throw new AccessError("NOT_FOUND", "Produto não encontrado");
  await db.transaction(async (tx) => {
    const open = await tx.select().from(productPrices).where(and(
      eq(productPrices.productId, input.productId), eq(productPrices.audience, input.audience), isNull(productPrices.validUntil)));
    const prev = open[0];
    if (prev && prev.amountCents === input.amountCents) return;
    if (prev) await tx.update(productPrices).set({ validUntil: input.now }).where(eq(productPrices.id, prev.id));
    if (input.amountCents !== null)
      await tx.insert(productPrices).values({
        productId: input.productId, audience: input.audience, amountCents: input.amountCents,
        maxInstallments: prev?.maxInstallments ?? 1, validFrom: input.now,
      });
    await tx.insert(auditLog).values({
      actorId: input.actorId, action: "price.set", subjectType: "product", subjectId: input.productId,
      meta: { audience: input.audience, from: prev?.amountCents ?? null, to: input.amountCents },
    });
  });
}

export async function createCohort(
  db: Db,
  input: { actorId: string; productId: string; name: string; startsAt: Date; endsAt: Date; capacity?: number | null },
) {
  await requireAdmin(db, input.actorId);
  if (!input.name.trim()) throw new AccessError("INVALID", "Informe o nome da turma");
  if (input.endsAt <= input.startsAt) throw new AccessError("INVALID", "O fim precisa ser depois do início");
  const [c] = await db.insert(cohorts).values({
    productId: input.productId, name: input.name.trim(), startsAt: input.startsAt, endsAt: input.endsAt,
    capacity: input.capacity ?? null,
  }).returning();
  await db.insert(auditLog).values({
    actorId: input.actorId, action: "cohort.create", subjectType: "cohort", subjectId: c!.id, meta: { name: c!.name },
  });
  return c!;
}

export async function listCohorts(db: Db) {
  return db.select({ c: cohorts, product: products }).from(cohorts)
    .innerJoin(products, eq(products.id, cohorts.productId)).orderBy(desc(cohorts.startsAt));
}

