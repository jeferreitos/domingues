import { describe, it, expect } from "vitest";
import {
  computeExpiry, isEntitlementActive, isMember, expiringSoon, buildShowcase, canPurchase,
  resolvePrice, expandOccurrences, freeSlots, canCancelFree, hasSeat, reminderTimes, consumesCredit,
  type ProductRule, type PriceRule, type EntitlementRecord, type AccessRequestRecord,
} from "./index";

const now = new Date("2026-03-10T12:00:00Z");
const d = (s: string) => new Date(s);
const prod = (id: string, o: Partial<ProductRule> = {}): ProductRule => ({
  id, slug: id, acquisition: "OPEN", grantsMembership: true, expiryPolicy: "NEVER",
  expiryWarningDays: 7, active: true, ...o,
});
const price = (productId: string, audience: "MEMBER" | "VISITOR", amountCents: number): PriceRule => ({
  productId, audience, amountCents, maxInstallments: 1, validFrom: d("2026-01-01T00:00:00Z"),
});
const ent = (productId: string, o: Partial<EntitlementRecord> = {}): EntitlementRecord => ({
  id: `e-${productId}`, userId: "u1", productId, status: "ACTIVE",
  startsAt: d("2026-01-01T00:00:00Z"), expiresAt: null, ...o,
});

describe("expiração", () => {
  it("NEVER não expira", () => expect(computeExpiry({ expiryPolicy: "NEVER" }, now)).toBeNull());
  it("FIXED_DAYS soma dias", () =>
    expect(computeExpiry({ expiryPolicy: "FIXED_DAYS", expiryDays: 30 }, now)).toEqual(d("2026-04-09T12:00:00Z")));
  it("FIXED_DATE usa a data", () => {
    const date = d("2026-12-31T00:00:00Z");
    expect(computeExpiry({ expiryPolicy: "FIXED_DATE", expiryDate: date }, now)).toEqual(date);
  });
  it("PER_PERIOD exige fim do período", () => {
    expect(() => computeExpiry({ expiryPolicy: "PER_PERIOD" }, now)).toThrow();
    expect(computeExpiry({ expiryPolicy: "PER_PERIOD" }, now, d("2026-04-10T00:00:00Z"))).toEqual(d("2026-04-10T00:00:00Z"));
  });
  it("FIXED_DAYS sem dias é erro de configuração", () =>
    expect(() => computeExpiry({ expiryPolicy: "FIXED_DAYS" }, now)).toThrow());
});

describe("acesso efetivo", () => {
  it("bloqueia no instante da expiração mesmo com status ACTIVE", () => {
    const e = ent("a", { expiresAt: d("2026-03-10T12:00:00Z") });
    expect(isEntitlementActive(e, now)).toBe(false);
  });
  it("revogado nunca vale", () => expect(isEntitlementActive(ent("a", { status: "REVOKED" }), now)).toBe(false));
  it("ainda não começou", () =>
    expect(isEntitlementActive(ent("a", { startsAt: d("2026-04-01T00:00:00Z") }), now)).toBe(false));
  it("avisa quem vence dentro da janela", () => {
    const ps = [prod("a")];
    const soon = ent("a", { expiresAt: d("2026-03-15T00:00:00Z") });
    const far = ent("a", { id: "x", expiresAt: d("2026-06-01T00:00:00Z") });
    expect(expiringSoon([soon, far], ps, now)).toEqual([soon]);
  });
});

describe("associação e preço", () => {
  const ps = [prod("terapia"), prod("ebook", { grantsMembership: false })];
  it("membro = acesso ativo em produto que concede associação", () => {
    expect(isMember([ent("terapia")], ps, "u1", now)).toBe(true);
    expect(isMember([ent("ebook")], ps, "u1", now)).toBe(false);
    expect(isMember([ent("terapia", { expiresAt: d("2026-03-01T00:00:00Z") })], ps, "u1", now)).toBe(false);
  });
  const prices = [price("x", "VISITOR", 50000), price("x", "MEMBER", 40000)];
  it("membro paga preço de membro e vê a economia", () => {
    const r = resolvePrice(prices, "x", true, now)!;
    expect(r.amountCents).toBe(40000);
    expect(r.memberSavingsCents).toBe(10000);
  });
  it("visitante paga cheio", () => expect(resolvePrice(prices, "x", false, now)!.amountCents).toBe(50000));
  it("membro sem preço de membro cai no de visitante", () =>
    expect(resolvePrice([price("x", "VISITOR", 50000)], "x", true, now)!.amountCents).toBe(50000));
  it("sem preço => null", () => expect(resolvePrice([], "x", false, now)).toBeNull());
  it("ignora preço vencido", () => {
    const old = { ...price("x", "VISITOR", 1), validUntil: d("2026-02-01T00:00:00Z") };
    expect(resolvePrice([old], "x", false, now)).toBeNull();
  });
});

describe("vitrine", () => {
  const products = [
    prod("terapia"),
    prod("ebook", { grantsMembership: false }),
    prod("d7", { acquisition: "GATED" }),
  ];
  const prices = [
    price("terapia", "VISITOR", 30000), price("terapia", "MEMBER", 25000),
    price("ebook", "VISITOR", 5000), price("ebook", "MEMBER", 3000),
    price("d7", "VISITOR", 200000), price("d7", "MEMBER", 150000),
  ];
  const base = { userId: "u1", now, products, prices, entitlements: [] as EntitlementRecord[], accessRequests: [] as AccessRequestRecord[] };

  it("visitante: abertos compráveis, fechado com cadeado", () => {
    const s = buildShowcase(base);
    expect(s.get("terapia")!.state).toBe("BUYABLE");
    expect(s.get("d7")!.state).toBe("GATED_LOCKED");
  });
  it("quem tem terapia vê preço de membro no e-book", () => {
    const s = buildShowcase({ ...base, entitlements: [ent("terapia")] });
    expect(s.get("terapia")!.state).toBe("OWNED");
    const eb = s.get("ebook")!;
    expect(eb.state === "BUYABLE" && eb.price.amountCents).toBe(3000);
  });
  it("fechado: pedido pendente, depois aprovado libera compra", () => {
    const req = (status: AccessRequestRecord["status"]): AccessRequestRecord => ({ userId: "u1", productId: "d7", status });
    expect(buildShowcase({ ...base, accessRequests: [req("CALL_SCHEDULED")] }).get("d7")!.state).toBe("GATED_PENDING");
    const approved = { ...base, accessRequests: [req("APPROVED")] };
    expect(buildShowcase(approved).get("d7")!.state).toBe("GATED_APPROVED");
    expect(canPurchase(approved, "d7").ok).toBe(true);
  });
  it("não compra fechado sem aprovação (validação server-side)", () => {
    expect(canPurchase(base, "d7")).toEqual({ ok: false, reason: "GATED_NOT_APPROVED" });
  });
  it("aprovação vencida volta ao cadeado", () => {
    const r: AccessRequestRecord = { userId: "u1", productId: "d7", status: "APPROVED", approvalExpiresAt: d("2026-03-01T00:00:00Z") };
    expect(buildShowcase({ ...base, accessRequests: [r] }).get("d7")!.state).toBe("GATED_LOCKED");
  });
  it("não compra o que já tem", () =>
    expect(canPurchase({ ...base, entitlements: [ent("terapia")] }, "terapia")).toEqual({ ok: false, reason: "ALREADY_OWNED" }));
  it("expirado vira renovação", () => {
    const s = buildShowcase({ ...base, entitlements: [ent("terapia", { expiresAt: d("2026-03-01T00:00:00Z") })] });
    const t = s.get("terapia")!;
    expect(t.state === "BUYABLE" && t.renewal).toBe(true);
  });
  it("produto inativo some da vitrine", () => {
    const s = buildShowcase({ ...base, products: [prod("terapia", { active: false })] });
    expect(s.size).toBe(0);
  });
  it("marca 'vencendo em breve'", () => {
    const s = buildShowcase({ ...base, entitlements: [ent("terapia", { expiresAt: d("2026-03-14T00:00:00Z") })] });
    const t = s.get("terapia")!;
    expect(t.state === "OWNED" && t.expiringSoon).toBe(true);
  });
});

describe("agenda", () => {
  // 2026-03-10 é terça (weekday 2)
  const rules = [{ weekday: 2, startMinutes: 14 * 60, endMinutes: 17 * 60 }];
  it("gera slots e remove ocupados e os sem antecedência", () => {
    const slots = freeSlots({
      from: d("2026-03-10T00:00:00Z"), to: d("2026-03-11T00:00:00Z"), rules, slotMinutes: 60, now,
      busy: [{ start: d("2026-03-10T15:00:00Z"), end: d("2026-03-10T16:00:00Z") }],
      minNoticeHours: 0,
    });
    expect(slots.map((s) => s.start.toISOString())).toEqual(["2026-03-10T14:00:00.000Z", "2026-03-10T16:00:00.000Z"]);
  });
  it("respeita antecedência mínima", () => {
    const slots = freeSlots({
      from: d("2026-03-10T00:00:00Z"), to: d("2026-03-11T00:00:00Z"), rules, slotMinutes: 60, now, busy: [], minNoticeHours: 3,
    });
    expect(slots.map((s) => s.start.getUTCHours())).toEqual([15, 16]); // 12h + 3h = 15h => 15h já vale
  });
  it("cancelamento gratuito conforme antecedência", () => {
    expect(canCancelFree(d("2026-03-11T12:00:00Z"), now, 24)).toBe(true);
    expect(canCancelFree(d("2026-03-11T11:00:00Z"), now, 24)).toBe(false);
  });
  it("vagas", () => {
    expect(hasSeat(null, 0)).toBe(true);
    expect(hasSeat(null, 1)).toBe(false);
    expect(hasSeat(10, 9)).toBe(true);
    expect(hasSeat(10, 10)).toBe(false);
  });
  it("lembretes só no futuro", () =>
    expect(reminderTimes(d("2026-03-10T20:00:00Z"), [24, 1], now)).toEqual([d("2026-03-10T19:00:00Z")]));
});

describe("Jornada D7 libera tudo enquanto durar", () => {
  const products = [prod("d7", { acquisition: "GATED", includesAllProducts: true }), prod("terapia"), prod("ebook", { grantsMembership: false })];
  const base = { userId: "u1", now, products, prices: [price("terapia", "VISITOR", 100)], accessRequests: [] as AccessRequestRecord[] };
  const d7 = ent("d7", { expiresAt: d("2026-04-15T00:00:00Z") });
  it("produtos ficam OWNED via inclusão", () => {
    const s = buildShowcase({ ...base, entitlements: [d7] });
    const t = s.get("terapia")!;
    expect(t.state === "OWNED" && t.via).toBe("INCLUDED");
    expect(canPurchase({ ...base, entitlements: [d7] }, "terapia")).toEqual({ ok: false, reason: "ALREADY_OWNED" });
  });
  it("expira junto: depois do fim, volta a ser comprável", () => {
    const later = new Date("2026-04-16T00:00:00Z");
    const s = buildShowcase({ ...base, now: later, entitlements: [d7] });
    expect(s.get("terapia")!.state).toBe("BUYABLE");
  });
  it("compra direta continua valendo depois que o D7 acaba", () => {
    const later = new Date("2026-04-16T00:00:00Z");
    const s = buildShowcase({ ...base, now: later, entitlements: [d7, ent("terapia", { id: "t" })] });
    const t = s.get("terapia")!;
    expect(t.state === "OWNED" && t.via).toBe("DIRECT");
  });
});

describe("créditos de sessão", () => {
  it("falta e cancelamento não consomem; comparecimento consome", () => {
    expect(consumesCredit("NO_SHOW")).toBe(false);
    expect(consumesCredit("CANCELLED")).toBe(false);
    expect(consumesCredit("ATTENDED")).toBe(true);
  });
});

describe("preço do e-book (definido pelo cliente)", () => {
  const products = [prod("terapia"), prod("ebook", { grantsMembership: false })];
  const prices = [price("ebook", "VISITOR", 2990), price("ebook", "MEMBER", 1490), price("terapia", "VISITOR", 1)];
  const base = { userId: "u1", now, products, prices, accessRequests: [] as AccessRequestRecord[] };
  it("nunca comprou: R$ 29,90", () => {
    const e = buildShowcase({ ...base, entitlements: [] }).get("ebook")!;
    expect(e.state === "BUYABLE" && e.price.amountCents).toBe(2990);
  });
  it("já tem produto: R$ 14,90 com 29,90 riscado", () => {
    const e = buildShowcase({ ...base, entitlements: [ent("terapia")] }).get("ebook")!;
    expect(e.state === "BUYABLE" && [e.price.amountCents, e.price.visitorAmountCents]).toEqual([1490, 2990]);
  });
});

describe("séries de encontros", () => {
  it("terças e quintas às 20h por 2 semanas", () => {
    // 2026-03-10 é terça
    const r = expandOccurrences("2026-03-10", "20:00", 2, [2, 4]);
    expect(r.map((x) => x.toISOString())).toEqual([
      "2026-03-10T23:00:00.000Z", "2026-03-12T23:00:00.000Z", "2026-03-17T23:00:00.000Z", "2026-03-19T23:00:00.000Z",
    ]);
  });
  it("sem dias escolhidos repete o dia da semana da data inicial", () =>
    expect(expandOccurrences("2026-03-10", "14:30", 3).map((x) => x.toISOString().slice(0, 10))).toEqual(["2026-03-10", "2026-03-17", "2026-03-24"]));
  it("valida entradas", () => {
    expect(() => expandOccurrences("10/03/2026", "20:00", 1)).toThrow();
    expect(() => expandOccurrences("2026-03-10", "20:00", 0)).toThrow();
    expect(() => expandOccurrences("2026-13-40", "20:00", 1)).toThrow();
  });
});
