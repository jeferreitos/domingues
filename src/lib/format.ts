/** "49,90" ou "49.90" → 4990. Vazio → null. Inválido → NaN. */
export function parseBRLToCents(raw: string): number | null {
  const t = raw.trim().replace(/^R\$\s*/i, "");
  if (!t) return null;
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : NaN;
}

/** "2026-03-31" → fim do dia no horário de Brasília. */
export function endOfDayBR(date: string): Date { return new Date(`${date}T23:59:59-03:00`); }
export function startOfDayBR(date: string): Date { return new Date(`${date}T00:00:00-03:00`); }

export const fmtDate = (d: Date | null) =>
  d ? d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "sem vencimento";
export const fmtMoney = (c: number | null) =>
  c == null ? "" : (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtDateTime = (d: Date) =>
  d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    .replace(".", "");
