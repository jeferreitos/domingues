import { and, eq, gt, isNull, like, or } from "drizzle-orm";
import { calendarEvents, eventParticipants, notifications } from "@/db/schema";
import { scheduleEventReminders } from "./notifications";
import type { Db } from "./types";

/**
 * Quem ganha acesso a um produto em grupo entra sozinho nos próximos encontros daquele grupo
 * (os que já estão marcados e ainda não aconteceram), com os lembretes.
 */
export async function enrollInFutureEvents(
  db: Db, input: { userId: string; productId: string; cohortId?: string | null; now: Date },
) {
  const evs = await db.select().from(calendarEvents).where(and(
    eq(calendarEvents.productId, input.productId), eq(calendarEvents.type, "GROUP_MEETING"),
    eq(calendarEvents.status, "SCHEDULED"), gt(calendarEvents.startsAt, input.now),
    input.cohortId ? or(isNull(calendarEvents.cohortId), eq(calendarEvents.cohortId, input.cohortId)) : isNull(calendarEvents.cohortId),
  ));
  let n = 0;
  for (const ev of evs) {
    const [already] = await db.select().from(eventParticipants).where(and(
      eq(eventParticipants.eventId, ev.id), eq(eventParticipants.userId, input.userId)));
    if (already) continue;
    await db.insert(eventParticipants).values({ eventId: ev.id, userId: input.userId });
    await scheduleEventReminders(db, ev.id, [24, 1], input.now);
    n++;
  }
  return n;
}

/** Quem perde o acesso sai dos próximos encontros do grupo e dos lembretes deles. */
export async function removeFromFutureEvents(db: Db, input: { userId: string; productId: string; now: Date }) {
  const evs = await db.select().from(calendarEvents).where(and(
    eq(calendarEvents.productId, input.productId), eq(calendarEvents.type, "GROUP_MEETING"),
    eq(calendarEvents.status, "SCHEDULED"), gt(calendarEvents.startsAt, input.now)));
  for (const ev of evs) {
    await db.delete(eventParticipants).where(and(eq(eventParticipants.eventId, ev.id), eq(eventParticipants.userId, input.userId)));
    await db.delete(notifications).where(and(
      eq(notifications.userId, input.userId), like(notifications.dedupeKey, `reminder:${ev.id}:%`), gt(notifications.sendAt, input.now)));
  }
}
