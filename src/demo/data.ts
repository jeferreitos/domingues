import { PRODUCT_SEEDS } from "@/catalog/products.seed";
import type { AccessRequestRecord, EntitlementRecord, PriceRule, ProductRule } from "@/domain";

/**
 * DADOS DE DEMONSTRAÇÃO. Preços são FICTÍCIOS (o cliente ainda não informou os reais)
 * e existem só para exercitar a vitrine. Sai quando o banco entrar.
 */
export const DEMO_NOW = new Date("2026-03-10T12:00:00Z");
const DAY = 86_400_000;

const DEMO_PRICES: Record<string, [member: number, visitor: number]> = {
  terapia: [18000, 22000],
  "jornada-d7": [150000, 200000],
  "d7-grupo": [90000, 120000],
  "estudo-biblico": [4900, 7900],
  ebook: [1490, 2990], // preço real definido pelo cliente
  "despertar-digital": [120000, 160000],
};

export const demoProducts: ProductRule[] = PRODUCT_SEEDS.map((s) => ({
  id: s.slug, slug: s.slug, acquisition: s.acquisition, grantsMembership: s.grantsMembership,
  includesAllProducts: s.includesAllProducts, expiryPolicy: s.expiryPolicy, expiryDays: s.expiryDays,
  expiryWarningDays: 7, active: true,
}));

export const demoPrices: PriceRule[] = Object.entries(DEMO_PRICES).flatMap(([productId, [m, v]]) => [
  { productId, audience: "MEMBER" as const, amountCents: m, maxInstallments: 3, validFrom: new Date("2026-01-01") },
  { productId, audience: "VISITOR" as const, amountCents: v, maxInstallments: 3, validFrom: new Date("2026-01-01") },
]);

const ent = (productId: string, expiresInDays: number | null): EntitlementRecord => ({
  id: `e-${productId}`, userId: "demo", productId, status: "ACTIVE",
  startsAt: new Date(DEMO_NOW.getTime() - 10 * DAY),
  expiresAt: expiresInDays == null ? null : new Date(DEMO_NOW.getTime() + expiresInDays * DAY),
});

export const DEMO_NOTIFICATIONS = [
  { id: "n1", title: "Aula de estudo bíblico hoje", body: "Hoje às 20h, online.", when: "há 2 horas", read: false },
  { id: "n2", title: "Novo lançamento", body: "Em breve: nova turma do D7 em grupo.", when: "ontem", read: false },
  { id: "n3", title: "Call de apresentação marcada", body: "Quinta, 15h.", when: "há 3 dias", read: true },
];

export interface Profile {
  label: string;
  description: string;
  entitlements: EntitlementRecord[];
  accessRequests: AccessRequestRecord[];
}

export const PROFILES: Record<string, Profile> = {
  visitante: { label: "Visitante", description: "Nunca comprou nada", entitlements: [], accessRequests: [] },
  terapia: { label: "Cliente de terapia", description: "Tem Terapia ativa → preço de membro nos demais", entitlements: [ent("terapia", null)], accessRequests: [] },
  "d7-individual": { label: "Jornada D7 (individual)", description: "Libera todos os produtos até o fim das 7 semanas", entitlements: [ent("jornada-d7", 20)], accessRequests: [] },
  "d7-acabando": { label: "D7 acabando", description: "Faltam 3 dias: aviso de expiração", entitlements: [ent("jornada-d7", 3)], accessRequests: [] },
  "aguardando-call": { label: "Pediu mentoria", description: "Solicitou a Jornada D7 e tem call marcada", entitlements: [], accessRequests: [{ userId: "demo", productId: "jornada-d7", status: "CALL_SCHEDULED" }] },
  "aprovado": { label: "Aprovado após call", description: "Equipe liberou o D7 em grupo para pagar", entitlements: [ent("ebook", null)], accessRequests: [{ userId: "demo", productId: "d7-grupo", status: "APPROVED" }] },
};
