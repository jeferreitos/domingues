/** Regras de agenda que independem do Google: slots livres, cancelamento, vagas. */

export interface Interval { start: Date; end: Date }
export interface Rule { weekday: number; startMinutes: number; endMinutes: number }

const MIN = 60_000;

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/**
 * Gera horários livres no intervalo [from, to): regras semanais − eventos ocupados.
 * Opera em UTC para ser determinístico; a camada de app converte para America/Sao_Paulo
 * ao montar `rules` (TODO: decidir fuso do atendimento — ver pendências).
 */
export function freeSlots(opts: {
  from: Date; to: Date; rules: Rule[]; busy: Interval[]; slotMinutes: number; now: Date;
  minNoticeHours?: number;
}): Interval[] {
  const { from, to, rules, busy, slotMinutes, now, minNoticeHours = 0 } = opts;
  const earliest = now.getTime() + minNoticeHours * 60 * MIN;
  const slots: Interval[] = [];
  const day = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  for (; day < to; day.setUTCDate(day.getUTCDate() + 1)) {
    for (const r of rules.filter((x) => x.weekday === day.getUTCDay())) {
      for (let m = r.startMinutes; m + slotMinutes <= r.endMinutes; m += slotMinutes) {
        const start = new Date(day.getTime() + m * MIN);
        const slot = { start, end: new Date(start.getTime() + slotMinutes * MIN) };
        if (slot.start < from || slot.end > to) continue;
        if (slot.start.getTime() < earliest) continue;
        if (busy.some((b) => overlaps(slot, b))) continue;
        slots.push(slot);
      }
    }
  }
  return slots;
}

/** Pode cancelar/remarcar sem perder o crédito? */
export function canCancelFree(eventStart: Date, now: Date, minNoticeHours: number): boolean {
  return eventStart.getTime() - now.getTime() >= minNoticeHours * 60 * MIN;
}

export function hasSeat(capacity: number | null, booked: number): boolean {
  return capacity == null ? booked < 1 : booked < capacity;
}

/** Instantes de lembrete (ex.: [24, 1] horas antes) que ainda estão no futuro. */
export function reminderTimes(eventStart: Date, hoursBefore: number[], now: Date): Date[] {
  return hoursBefore
    .map((h) => new Date(eventStart.getTime() - h * 60 * MIN))
    .filter((t) => t > now);
}

export type AttendanceStatus = "BOOKED" | "CANCELLED" | "ATTENDED" | "NO_SHOW";

/**
 * Política do cliente: a sessão é paga antecipadamente e, se a pessoa falta, a equipe
 * REAGENDA — então falta (NO_SHOW) e cancelamento NÃO consomem crédito; só comparecimento.
 */
export function consumesCredit(status: AttendanceStatus): boolean {
  return status === "ATTENDED";
}

/**
 * Datas de uma série de encontros. `startDate` = "AAAA-MM-DD", `time` = "HH:MM" (horário de Brasília,
 * que não tem horário de verão desde 2019), `weeks` semanas contadas a partir do início,
 * `weekdays` = dias da semana (0=dom..6=sáb); vazio => só o dia da semana da data inicial.
 */
export function expandOccurrences(startDate: string, time: string, weeks: number, weekdays: number[] = []): Date[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{2}:\d{2}$/.test(time)) throw new Error("Data ou hora inválida");
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) throw new Error("Semanas deve ser de 1 a 52");
  const first = new Date(`${startDate}T12:00:00Z`);
  if (Number.isNaN(first.getTime())) throw new Error("Data inválida");
  const days = weekdays.length ? new Set(weekdays) : new Set([first.getUTCDay()]);
  const out: Date[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(first.getTime() + i * 86_400_000);
    if (!days.has(d.getUTCDay())) continue;
    out.push(new Date(`${d.toISOString().slice(0, 10)}T${time}:00-03:00`));
  }
  return out;
}
