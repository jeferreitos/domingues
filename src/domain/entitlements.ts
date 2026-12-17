import type { EntitlementRecord, ProductRule } from "./types";

const DAY_MS = 86_400_000;

/**
 * Calcula quando um acesso novo expira, conforme a política do produto.
 * `periodEnd` só é usado em PER_PERIOD (fim do período já pago, vindo do gateway).
 * Retorna null = não expira.
 */
export function computeExpiry(
  product: Pick<ProductRule, "expiryPolicy" | "expiryDays" | "expiryDate">,
  from: Date,
  periodEnd?: Date,
): Date | null {
  switch (product.expiryPolicy) {
    case "NEVER":
      return null;
    case "FIXED_DAYS":
      if (!product.expiryDays || product.expiryDays <= 0)
        throw new Error("FIXED_DAYS exige expiryDays > 0");
      return new Date(from.getTime() + product.expiryDays * DAY_MS);
    case "FIXED_DATE":
      if (!product.expiryDate) throw new Error("FIXED_DATE exige expiryDate");
      return product.expiryDate;
    case "PER_PERIOD":
      if (!periodEnd) throw new Error("PER_PERIOD exige periodEnd");
      return periodEnd;
  }
}

/**
 * Status EFETIVO — nunca confie só na coluna `status`: um job de expiração pode
 * atrasar, e o app precisa bloquear no instante certo.
 */
export function isEntitlementActive(e: EntitlementRecord, now: Date): boolean {
  if (e.status === "REVOKED") return false;
  if (e.startsAt.getTime() > now.getTime()) return false;
  if (e.expiresAt && e.expiresAt.getTime() <= now.getTime()) return false;
  // EXPIRED na coluna só é gravado pelo job quando expiresAt já passou.
  return e.status === "ACTIVE";
}

export function activeEntitlementFor(
  entitlements: EntitlementRecord[],
  userId: string,
  productId: string,
  now: Date,
): EntitlementRecord | undefined {
  return entitlements
    .filter((e) => e.userId === userId && e.productId === productId && isEntitlementActive(e, now))
    .sort((a, b) => (b.expiresAt?.getTime() ?? Infinity) - (a.expiresAt?.getTime() ?? Infinity))[0];
}

/**
 * Acesso a um produto, direto ou por inclusão (ex.: Jornada D7 libera todos os produtos
 * enquanto durar). Direto tem prioridade; `via` diz de onde veio, para a UI explicar.
 */
export function effectiveAccess(
  entitlements: EntitlementRecord[],
  products: ProductRule[],
  userId: string,
  productId: string,
  now: Date,
): { entitlement: EntitlementRecord; via: "DIRECT" | "INCLUDED" } | undefined {
  const direct = activeEntitlementFor(entitlements, userId, productId, now);
  if (direct) return { entitlement: direct, via: "DIRECT" };
  const bundleIds = new Set(products.filter((p) => p.includesAllProducts).map((p) => p.id));
  const bundle = entitlements
    .filter((e) => e.userId === userId && bundleIds.has(e.productId) && isEntitlementActive(e, now))
    .sort((a, b) => (b.expiresAt?.getTime() ?? Infinity) - (a.expiresAt?.getTime() ?? Infinity))[0];
  return bundle ? { entitlement: bundle, via: "INCLUDED" } : undefined;
}

/** Já teve (e perdeu) o produto? Útil para mostrar "Renovar" em vez de "Desbloquear". */
export function hadEntitlement(
  entitlements: EntitlementRecord[],
  userId: string,
  productId: string,
): boolean {
  return entitlements.some((e) => e.userId === userId && e.productId === productId);
}

/**
 * "Membro" = possui ao menos um acesso ativo a um produto que concede associação.
 * (Regra ainda a confirmar com o cliente — ver docs/decisoes-pendentes.md, item P1.)
 */
export function isMember(
  entitlements: EntitlementRecord[],
  products: ProductRule[],
  userId: string,
  now: Date,
): boolean {
  const granting = new Set(products.filter((p) => p.grantsMembership).map((p) => p.id));
  return entitlements.some(
    (e) => e.userId === userId && granting.has(e.productId) && isEntitlementActive(e, now),
  );
}

/** Acessos que vencem dentro da janela de aviso do produto (para o job de notificação). */
export function expiringSoon(
  entitlements: EntitlementRecord[],
  products: ProductRule[],
  now: Date,
): EntitlementRecord[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  return entitlements.filter((e) => {
    if (!e.expiresAt || !isEntitlementActive(e, now)) return false;
    const warn = byId.get(e.productId)?.expiryWarningDays ?? 0;
    return warn > 0 && e.expiresAt.getTime() - now.getTime() <= warn * DAY_MS;
  });
}

/** Créditos de sessão restantes; null = ilimitado. */
export function sessionsLeft(e: EntitlementRecord): number | null {
  if (e.sessionsTotal == null) return null;
  return Math.max(0, e.sessionsTotal - (e.sessionsUsed ?? 0));
}
