import type { Acquisition, ExpiryPolicy } from "@/domain";

/**
 * Catálogo inicial, com as respostas do cliente (docs/respostas-cliente.md).
 * `null` = ainda sem resposta (principalmente PREÇOS).
 */
export interface ProductSeed {
  slug: string;
  name: string;
  kind: "THERAPY" | "MENTORING_1ON1" | "MENTORING_GROUP" | "STUDY_GROUP" | "EBOOK" | "CONTENT_MENTORING";
  acquisition: Acquisition;
  grantsMembership: boolean;
  includesAllProducts?: boolean;
  expiryPolicy: ExpiryPolicy;
  expiryDays?: number;
  defaultDurationMin?: number;
  /** centavos; null = a definir */
  memberPriceCents: number | null;
  visitorPriceCents: number | null;
  notes: string;
}

export const PRODUCT_SEEDS: ProductSeed[] = [
  {
    slug: "terapia", name: "Terapia", kind: "THERAPY", acquisition: "OPEN", grantsMembership: true,
    expiryPolicy: "NEVER", // TODO(cliente): como "para de fazer terapia"? ver P7
    defaultDurationMin: 50, memberPriceCents: 7790, visitorPriceCents: 9700,
    notes: "Sempre online, 50 min (R$ 97,00 visitante / R$ 77,90 membro por sessão). Atende seg–sex 14h–21h. Remarcar: 1h de antecedência. Pago antecipado; falta => reagenda (não consome crédito). Sem terapia => acesso bloqueado, salvo outro produto ativo.",
  },
  {
    slug: "jornada-d7", name: "Jornada D7 (mentoria individual)", kind: "MENTORING_1ON1", acquisition: "GATED",
    grantsMembership: true, includesAllProducts: true,
    expiryPolicy: "FIXED_DAYS", expiryDays: 49, // 7 semanas; expira junto, inclusive o acesso total
    defaultDurationMin: 50, // 2 encontros/semana de 50 min; seg–sex 14h–21h
    memberPriceCents: 399700, visitorPriceCents: 599700, // até 12x com juros
    notes: "2 encontros/semana online por 7 semanas. Libera todos os produtos enquanto durar. Anotações/exercícios no app. Liberação manual: Domingues e Keisy.",
  },
  {
    slug: "d7-grupo", name: "D7 em grupo", kind: "MENTORING_GROUP", acquisition: "GATED", grantsMembership: true,
    expiryPolicy: "FIXED_DATE", // = fim da turma (cohorts.ends_at)
    defaultDurationMin: 50, memberPriceCents: 9700, visitorPriceCents: 9700,
    notes: "Terças e quintas às 20:00, 50 min, 7 semanas, 50 vagas. Turma 1 começa em 20/12/2026 (1º encontro 22/12).",
  },
  {
    slug: "estudo-biblico", name: "Grupo de estudo bíblico", kind: "STUDY_GROUP", acquisition: "OPEN", grantsMembership: true,
    expiryPolicy: "FIXED_DAYS", expiryDays: 30, // mensalidade; sem renovar, bloqueia
    memberPriceCents: 990, visitorPriceCents: 1490,
    notes: "Aula online 2x/semana com Domingues e professores convidados; indicações de livros; devocionais; desafio de ler a Bíblia em 1 ano. Sem viés religioso (diferencial). Mensalidade R$ 14,90 visitante / R$ 9,90 membro; sem pagar, bloqueia na hora.",
  },
  {
    slug: "ebook", name: "E-book", kind: "EBOOK", acquisition: "OPEN", grantsMembership: true, // quem compra só o e-book vira membro
    expiryPolicy: "NEVER", memberPriceCents: 1490, visitorPriceCents: 2990,
    notes: "R$ 29,90 para quem nunca comprou na comunidade; R$ 14,90 (29,90 riscado) para quem já tem algum produto. Só download do arquivo (sem leitor no app). Arquivo enviado: "Deus não te criou para ser pobre" (confirmar nome com o cliente).",
  },
  {
    slug: "despertar-digital", name: "Despertar Digital", kind: "CONTENT_MENTORING", acquisition: "GATED", grantsMembership: true,
    expiryPolicy: "FIXED_DAYS", expiryDays: 56, // 8 semanas
    defaultDurationMin: 60, memberPriceCents: 199700, visitorPriceCents: 499700, // até 12x com juros
    notes: "Mentoria individual de 8 semanas, 1h/semana + grupo de WhatsApp. Acesso expira no fim. Instagram: @despertar_digital01.",
  },
];
