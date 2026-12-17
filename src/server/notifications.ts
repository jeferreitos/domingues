import { and, desc, eq, isNull, lte, sql } from "drizzle-orm";
import { eventParticipants, calendarEvents, notifications } from "@/db/schema";
import { reminderTimes } from "@/domain";
import type { Db } from "./types";

type Kind = (typeof notifications.$inferInsert)["kind"];

export interface NewNotification {
  userId: string; kind: Kind; title: string; body: string;
  productId?: string | null; url?: string | null; sendAt?: Date;
  /** Evita duplicar o mesmo aviso (ex.: "reminder:<evento>:24h"). */
  dedupeKey?: string;
}

/** Cria um aviso in-app. Com `dedupeKey`, criar duas vezes não duplica. */
export async function notify(db: Db, n: NewNotification) {
  await db.insert(notifications).values({
    userId: n.userId, kind: n.kind, title: n.title, body: n.body,
    productId: n.productId ?? null, url: n.url ?? null, sendAt: n.sendAt ?? new Date(),
    dedupeKey: n.dedupeKey ?? null,
  }).onConflictDoNothing();
}

/** Avisos já "vencidos" (sendAt <= agora), mais novos primeiro, + contador de não lidos. */
export async function listForUser(db: Db, userId: string, now: Date, limit = 30) {
  const due = and(eq(notifications.userId, userId), lte(notifications.sendAt, now));
  const [items, [unread]] = await Promise.all([
    db.select().from(notifications).where(due).orderBy(desc(notifications.sendAt)).limit(limit),
    db.select({ n: sql<number>`count(*)::int` }).from(notifications).where(and(due, isNull(notifications.readAt))),
  ]);
  return { items, unreadCount: unread?.n ?? 0 };
}

/** Só marca como lido o que pertence ao usuário. */
export async function markRead(db: Db, userId: string, id: string, now: Date) {
  await db.update(notifications).set({ readAt: now })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNull(notifications.readAt)));
}

export async function markAllRead(db: Db, userId: string, now: Date) {
  await db.update(notifications).set({ readAt: now })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

/**
 * Agenda os lembretes (ex.: 24h e 1h antes) de um evento para todos os inscritos.
 * Idempotente: pode rodar de novo (ex.: evento remarcado não duplica o mesmo lembrete).
 */
export async function scheduleEventReminders(
  db: Db, eventId: string, hoursBefore: number[], now: Date,
) {
  const [ev] = await db.select().from(calendarEvents).where(eq(calendarEvents.id, eventId));
  if (!ev || ev.status !== "SCHEDULED") return 0;
  const people = await db.select().from(eventParticipants)
    .where(and(eq(eventParticipants.eventId, eventId), eq(eventParticipants.status, "BOOKED")));
  const times = reminderTimes(ev.startsAt, hoursBefore, now);
  let created = 0;
  for (const p of people) {
    for (const t of times) {
      const h = Math.round((ev.startsAt.getTime() - t.getTime()) / 3_600_000);
      await notify(db, {
        userId: p.userId, kind: "EVENT_REMINDER", productId: ev.productId, sendAt: t,
        title: h >= 24 ? "Amanhã tem encontro" : "Seu encontro é daqui a pouco",
        body: ev.title, url: "/agenda", dedupeKey: `reminder:${eventId}:${h}h`,
      });
      created++;
    }
  }
  return created;
}
