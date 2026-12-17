import { effectiveAccess, hadEntitlement, isMember } from "./entitlements";
import { resolvePrice, type ResolvedPrice } from "./pricing";
import type {
  AccessRequestRecord, EntitlementRecord, PriceRule, ProductRule,
} from "./types";

/**
 * Estado de cada card da vitrine para um usuário. A UI só renderiza este estado;
 * toda decisão de "pode comprar? mostra cadeado? qual botão?" mora aqui.
 */
export type ShowcaseState =
  | { state: "OWNED"; via: "DIRECT" | "INCLUDED"; expiresAt: Date | null; expiringSoon: boolean }
  | { state: "BUYABLE"; price: ResolvedPrice; renewal: boolean }
  | { state: "NO_PRICE" } // aberto mas sem preço cadastrado
  | { state: "GATED_LOCKED"; canRequest: true } // fechado: pedir/agendar call
  | { state: "GATED_PENDING"; status: "REQUESTED" | "CALL_SCHEDULED" }
  | { state: "GATED_APPROVED"; price: ResolvedPrice | null; renewal: boolean } // liberado p/ pagar
  | { state: "GATED_REJECTED" };

export interface ShowcaseInput {
  userId: string;
  now: Date;
  products: ProductRule[];
  prices: PriceRule[];
  entitlements: EntitlementRecord[];
  accessRequests: AccessRequestRecord[];
}

const DAY_MS = 86_400_000;

export function buildShowcase(input: ShowcaseInput): Map<string, ShowcaseState> {
  const { userId, now, products, prices, entitlements, accessRequests } = input;
  const member = isMember(entitlements, products, userId, now);
  const out = new Map<string, ShowcaseState>();

  for (const p of products.filter((x) => x.active)) {
    const access = effectiveAccess(entitlements, products, userId, p.id, now);
    if (access) {
      const owned = access.entitlement;
      const warn = (p.expiryWarningDays ?? 0) * DAY_MS;
      out.set(p.id, {
        state: "OWNED",
        via: access.via,
        expiresAt: owned.expiresAt,
        expiringSoon: !!owned.expiresAt && warn > 0 && owned.expiresAt.getTime() - now.getTime() <= warn,
      });
      continue;
    }

    const renewal = hadEntitlement(entitlements, userId, p.id);
    const price = resolvePrice(prices, p.id, member, now);

    if (p.acquisition === "OPEN") {
      out.set(p.id, price ? { state: "BUYABLE", price, renewal } : { state: "NO_PRICE" });
      continue;
    }

    // GATED: olha a solicitação mais recente
    const req = accessRequests
      .filter((r) => r.userId === userId && r.productId === p.id)
      .at(-1);
    if (!req || req.status === "CANCELLED") out.set(p.id, { state: "GATED_LOCKED", canRequest: true });
    else if (req.status === "REJECTED") out.set(p.id, { state: "GATED_REJECTED" });
    else if (req.status === "REQUESTED" || req.status === "CALL_SCHEDULED")
      out.set(p.id, { state: "GATED_PENDING", status: req.status });
    else if (req.approvalExpiresAt && req.approvalExpiresAt <= now)
      out.set(p.id, { state: "GATED_LOCKED", canRequest: true });
    else out.set(p.id, { state: "GATED_APPROVED", price, renewal });
  }
  return out;
}

export type PurchaseCheck =
  | { ok: true; price: ResolvedPrice }
  | { ok: false; reason: "INACTIVE" | "ALREADY_OWNED" | "GATED_NOT_APPROVED" | "NO_PRICE" };

/** Validação server-side antes de criar o pedido — nunca confie no estado que a UI mostrou. */
export function canPurchase(input: ShowcaseInput, productId: string): PurchaseCheck {
  const p = input.products.find((x) => x.id === productId);
  if (!p || !p.active) return { ok: false, reason: "INACTIVE" };
  const st = buildShowcase(input).get(productId);
  if (!st) return { ok: false, reason: "INACTIVE" };
  switch (st.state) {
    case "OWNED":
      return { ok: false, reason: "ALREADY_OWNED" };
    case "BUYABLE":
      return { ok: true, price: st.price };
    case "GATED_APPROVED":
      return st.price ? { ok: true, price: st.price } : { ok: false, reason: "NO_PRICE" };
    case "NO_PRICE":
      return { ok: false, reason: "NO_PRICE" };
    default:
      return { ok: false, reason: "GATED_NOT_APPROVED" };
  }
}
