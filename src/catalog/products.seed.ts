import type { Acquisition, ExpiryPolicy } from "@/domain";

/**
 * Catálogo inicial. Tudo marcado com `TODO(cliente)` depende das respostas do
 * questionário (docs/decisoes-pendentes.md). Valores aqui são PLACEHOLDERS de
 * estrutura — nenhum preço/regra abaixo deve ser tomado como definitivo.
 */
export interface ProductSeed {
  slug: string;
  name: string;
  kind: "THERAPY" | "MENTORING_1ON1" | "MENTORING_GROUP" | "STUDY_GROUP" | "EBOOK" | "CONTENT_MENTORING";
  acquisition: Acquisition;
  grantsMembership: boolean;
  expiryPolicy: ExpiryPolicy;
  expiryDays?: number;
  /** centavos; null = a definir (TODO cliente) */
  memberPriceCents: number | null;
  visitorPriceCents: number | null;
}

export const PRODUCT_SEEDS: ProductSeed[] = [
  { slug: "terapia", name: "Terapia", kind: "THERAPY", acquisition: "OPEN", grantsMembership: true, expiryPolicy: "NEVER", memberPriceCents: null, visitorPriceCents: null },
  { slug: "jornada-d7", name: "Jornada D7 (mentoria individual)", kind: "MENTORING_1ON1", acquisition: "GATED", grantsMembership: true, expiryPolicy: "NEVER", memberPriceCents: null, visitorPriceCents: null },
  { slug: "d7-grupo", name: "D7 em grupo", kind: "MENTORING_GROUP", acquisition: "GATED", grantsMembership: true, expiryPolicy: "NEVER", memberPriceCents: null, visitorPriceCents: null },
  { slug: "estudo-biblico", name: "Grupo de estudo bíblico", kind: "STUDY_GROUP", acquisition: "OPEN", grantsMembership: true, expiryPolicy: "NEVER", memberPriceCents: null, visitorPriceCents: null },
  { slug: "ebook", name: "E-book", kind: "EBOOK", acquisition: "OPEN", grantsMembership: false, expiryPolicy: "NEVER", memberPriceCents: null, visitorPriceCents: null },
  { slug: "despertar-digital", name: "Despertar Digital", kind: "CONTENT_MENTORING", acquisition: "GATED", grantsMembership: true, expiryPolicy: "NEVER", memberPriceCents: null, visitorPriceCents: null },
];
