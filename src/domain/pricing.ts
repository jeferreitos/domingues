import type { Audience, PriceRule } from "./types";

export interface ResolvedPrice {
  audience: Audience;
  amountCents: number;
  maxInstallments: number;
  /** Quanto o visitante pagaria — para a UI mostrar "economize X sendo membro". */
  visitorAmountCents: number | null;
  memberSavingsCents: number;
}

function current(prices: PriceRule[], productId: string, audience: Audience, now: Date) {
  return prices
    .filter(
      (p) =>
        p.productId === productId &&
        p.audience === audience &&
        p.validFrom <= now &&
        (!p.validUntil || p.validUntil > now),
    )
    .sort((a, b) => b.validFrom.getTime() - a.validFrom.getTime())[0];
}

/**
 * Preço de membro vale se a pessoa é membro E existe preço de membro vigente;
 * caso contrário cai no preço de visitante. Sem preço algum => null (sob consulta).
 */
export function resolvePrice(
  prices: PriceRule[],
  productId: string,
  userIsMember: boolean,
  now: Date,
): ResolvedPrice | null {
  const visitor = current(prices, productId, "VISITOR", now);
  const member = current(prices, productId, "MEMBER", now);
  const chosen = userIsMember && member ? member : visitor;
  if (!chosen) return null;
  return {
    audience: chosen.audience,
    amountCents: chosen.amountCents,
    maxInstallments: chosen.maxInstallments,
    visitorAmountCents: visitor?.amountCents ?? null,
    memberSavingsCents:
      visitor && member ? Math.max(0, visitor.amountCents - member.amountCents) : 0,
  };
}

export function formatBRL(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
