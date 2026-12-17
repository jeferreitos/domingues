import { eq, asc } from "drizzle-orm";
import { accessRequests, entitlements, productPrices, products } from "@/db/schema";
import type { ShowcaseInput } from "@/domain";
import type { Db } from "./types";

/** Carrega do banco tudo que o motor precisa para montar a vitrine de um usuário. */
export async function loadShowcaseInput(db: Db, userId: string, now: Date, opts: { unlockAll?: boolean } = {}): Promise<ShowcaseInput & { catalog: { id: string; slug: string; name: string }[] }> {
  // Em sequência, de propósito: o pooler do Supabase (modo transaction) trava com várias
  // consultas simultâneas na mesma conexão (pipelining).
  const prods = await db.select().from(products).where(eq(products.active, true)).orderBy(asc(products.sortOrder));
  const prices = await db.select().from(productPrices);
  const ents = await db.select().from(entitlements).where(eq(entitlements.userId, userId));
  const reqs = await db.select().from(accessRequests).where(eq(accessRequests.userId, userId)).orderBy(asc(accessRequests.createdAt));
  // Administradores veem tudo liberado (para conferir as telas); isso não grava acesso nenhum.
  const synthetic = opts.unlockAll
    ? prods.filter((p) => !ents.some((e) => e.productId === p.id)).map((p) => ({
        id: `admin-${p.id}`, userId, productId: p.id, status: "ACTIVE" as const,
        startsAt: new Date(now.getTime() - 86_400_000), expiresAt: null, sessionsTotal: null, sessionsUsed: 0,
      }))
    : [];
  return {
    userId, now,
    catalog: prods.map((p) => ({ id: p.id, slug: p.slug, name: p.name })),
    products: prods.map((p) => ({
      id: p.id, slug: p.slug, acquisition: p.acquisition, grantsMembership: p.grantsMembership,
      includesAllProducts: p.includesAllProducts, expiryPolicy: p.expiryPolicy, expiryDays: p.expiryDays,
      expiryDate: p.expiryDate, expiryWarningDays: p.expiryWarningDays, active: p.active,
    })),
    prices: prices.map((p) => ({
      productId: p.productId, audience: p.audience, amountCents: p.amountCents,
      maxInstallments: p.maxInstallments, validFrom: p.validFrom, validUntil: p.validUntil,
    })),
    entitlements: [...ents, ...synthetic].map((e) => ({
      id: e.id, userId: e.userId, productId: e.productId, status: e.status,
      startsAt: e.startsAt, expiresAt: e.expiresAt, sessionsTotal: e.sessionsTotal, sessionsUsed: e.sessionsUsed,
    })),
    accessRequests: reqs.map((r) => ({
      userId: r.userId, productId: r.productId, status: r.status, approvalExpiresAt: r.approvalExpiresAt,
    })),
  };
}

