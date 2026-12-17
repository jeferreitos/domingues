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
