import { and, asc, desc, eq, gt, inArray, isNull, like, or } from "drizzle-orm";
import {
  auditLog, calendarEvents, cohorts, contentItems, entitlements, eventParticipants, notifications, products, sessionNotes, users,
} from "@/db/schema";
import { expandOccurrences, isEntitlementActive } from "@/domain";
import { AccessError } from "./access";
import { notify, scheduleEventReminders } from "./notifications";
import type { Db } from "./types";

async function requireAdmin(db: Db, actorId: string) {
  const [a] = await db.select().from(users).where(eq(users.id, actorId));
  if (!a || a.role !== "ADMIN") throw new AccessError("FORBIDDEN", "Apenas administradores");
}

const ONE_TO_ONE = new Set(["THERAPY", "MENTORING_1ON1", "CONTENT_MENTORING"]);

/**
 * Cria um encontro ou uma série (ex.: terças e quintas por 8 semanas).
 * 1:1 (terapia, mentoria individual, Despertar Digital): exige a pessoa.
 * Grupo: inscreve quem tem o produto ativo agora. Agenda os lembretes (24h e 1h antes).
 */
export async function createEvents(
  db: Db,
  input: {
    actorId: string; productId: string; title: string; startDate: string; time: string;
    durationMin: number; weeks?: number; weekdays?: number[];
    meetingUrl?: string; hostName?: string; userId?: string; cohortId?: string; now: Date;
  },
) {
  await requireAdmin(db, input.actorId);
  const [product] = await db.select().from(products).where(eq(products.id, input.productId));
  if (!product) throw new AccessError("NOT_FOUND", "Produto não encontrado");
  if (product.kind === "EBOOK") throw new AccessError("INVALID", "E-book não tem encontros");
  if (!input.title.trim()) throw new AccessError("INVALID", "Informe o título do encontro");
  if (!Number.isInteger(input.durationMin) || input.durationMin < 5 || input.durationMin > 480)
    throw new AccessError("INVALID", "Duração inválida");
  const oneToOne = ONE_TO_ONE.has(product.kind);
  if (oneToOne && !input.userId) throw new AccessError("INVALID", "Escolha a pessoa deste encontro");

  let dates: Date[];
  try { dates = expandOccurrences(input.startDate, input.time, input.weeks ?? 1, input.weekdays ?? []); }
  catch (e) { throw new AccessError("INVALID", (e as Error).message); }
  dates = dates.filter((d) => d > input.now);
  if (dates.length === 0) throw new AccessError("INVALID", "Todas as datas estão no passado");

  // Quem entra nos encontros de grupo: acessos ativos (diretos) ao produto.
  let participants: string[] = input.userId ? [input.userId] : [];
  let cohortId: string | null = null;
  if (input.cohortId) {
    if (oneToOne) throw new AccessError("INVALID", "Turma só vale para encontros em grupo");
    const [c] = await db.select().from(cohorts).where(eq(cohorts.id, input.cohortId));
    if (!c || c.productId !== product.id) throw new AccessError("INVALID", "Turma inválida para este produto");
    cohortId = c.id;
  }
  if (!oneToOne) {
    const ents = (await db.select().from(entitlements).where(eq(entitlements.productId, product.id)))
      .filter((e) => !cohortId || e.cohortId === cohortId);
    participants = [...new Set(ents.filter((e) => isEntitlementActive({
      id: e.id, userId: e.userId, productId: e.productId, status: e.status, startsAt: e.startsAt, expiresAt: e.expiresAt,
    }, input.now)).map((e) => e.userId))];
  }

  const created: string[] = [];
  for (const startsAt of dates) {
    const [ev] = await db.insert(calendarEvents).values({
      type: oneToOne ? "SESSION" : "GROUP_MEETING", productId: product.id, title: input.title.trim(),
      startsAt, endsAt: new Date(startsAt.getTime() + input.durationMin * 60_000),
      meetingUrl: input.meetingUrl?.trim() || null, hostName: input.hostName?.trim() || null,
      cohortId, capacity: oneToOne ? null : undefined, createdBy: input.actorId,
    }).returning();
    if (participants.length)
      await db.insert(eventParticipants).values(participants.map((userId) => ({ eventId: ev!.id, userId })));
    await scheduleEventReminders(db, ev!.id, [24, 1], input.now);
    created.push(ev!.id);
  }
  await db.insert(auditLog).values({
    actorId: input.actorId, action: "event.create", subjectType: "product", subjectId: product.id,
    meta: { title: input.title, count: created.length, participants: participants.length },
  });
  return { count: created.length, participants: participants.length, ids: created };
}

/** Cancela o encontro, tira os lembretes que ainda não chegaram e avisa os inscritos. */
export async function cancelEvent(db: Db, input: { actorId: string; eventId: string; now: Date }) {
  await requireAdmin(db, input.actorId);
  const [ev] = await db.select().from(calendarEvents).where(eq(calendarEvents.id, input.eventId));
  if (!ev) throw new AccessError("NOT_FOUND", "Encontro não encontrado");
  if (ev.status === "CANCELLED") throw new AccessError("CONFLICT", "Encontro já cancelado");
  const people = await db.select().from(eventParticipants).where(and(
    eq(eventParticipants.eventId, ev.id), eq(eventParticipants.status, "BOOKED")));
  await db.update(calendarEvents).set({ status: "CANCELLED" }).where(eq(calendarEvents.id, ev.id));
  await db.delete(notifications).where(and(
    like(notifications.dedupeKey, `reminder:${ev.id}:%`), gt(notifications.sendAt, input.now)));
  for (const p of people)
    await notify(db, {
      userId: p.userId, kind: "SCHEDULE", productId: ev.productId, title: "Encontro cancelado",
      body: `${ev.title} foi cancelado. A equipe vai combinar uma nova data.`, dedupeKey: `cancel:${ev.id}`,
    });
  await db.insert(auditLog).values({ actorId: input.actorId, action: "event.cancel", subjectType: "event", subjectId: ev.id });
}

export async function listUpcomingEvents(db: Db, now: Date) {
  const rows = await db.select({ e: calendarEvents, product: products }).from(calendarEvents)
    .innerJoin(products, eq(products.id, calendarEvents.productId))
    .where(and(eq(calendarEvents.status, "SCHEDULED"), gt(calendarEvents.endsAt, now)))
    .orderBy(asc(calendarEvents.startsAt)).limit(100);
  const ids = rows.map((r) => r.e.id);
  const parts = ids.length ? await db.select({ p: eventParticipants, user: users }).from(eventParticipants)
    .innerJoin(users, eq(users.id, eventParticipants.userId)).where(inArray(eventParticipants.eventId, ids)) : [];
  return rows.map((r) => ({ ...r, people: parts.filter((x) => x.p.eventId === r.e.id).map((x) => x.user.name) }));
}

/** Exercício ou anotação para uma pessoa. Se visível a ela, ela recebe um aviso. */
export async function addNote(
  db: Db,
  input: {
    actorId: string; clientId: string; productId: string; kind: "NOTE" | "EXERCISE";
    visibility: "CLIENT_VISIBLE" | "STAFF_ONLY"; body: string; dueAt?: Date | null;
  },
) {
  await requireAdmin(db, input.actorId);
  if (!input.body.trim()) throw new AccessError("INVALID", "Escreva o texto");
  const [client] = await db.select().from(users).where(eq(users.id, input.clientId));
  const [product] = await db.select().from(products).where(eq(products.id, input.productId));
  if (!client || !product) throw new AccessError("NOT_FOUND", "Pessoa ou produto não encontrado");
  const [n] = await db.insert(sessionNotes).values({
    clientId: input.clientId, productId: input.productId, authorId: input.actorId, kind: input.kind,
    visibility: input.visibility, body: input.body.trim(), dueAt: input.kind === "EXERCISE" ? input.dueAt ?? null : null,
  }).returning();
  if (input.visibility === "CLIENT_VISIBLE")
    await notify(db, {
      userId: input.clientId, kind: "SCHEDULE", productId: input.productId,
      title: input.kind === "EXERCISE" ? "Novo exercício para você" : "Nova anotação",
      body: product.name, url: `/produto/${product.slug}`, dedupeKey: `note:${n!.id}`,
    });
  return n!;
}

export async function addContent(
  db: Db,
  input: { actorId: string; productId: string; kind: "DEVOTIONAL" | "BOOK_TIP" | "LESSON_LINK" | "ANNOUNCEMENT"; title: string; body?: string; url?: string; publishAt: Date; now: Date },
) {
  await requireAdmin(db, input.actorId);
  if (!input.title.trim()) throw new AccessError("INVALID", "Informe o título");
  if (input.url && !/^https?:\/\//i.test(input.url.trim())) throw new AccessError("INVALID", "O link deve começar com http:// ou https://");
  const [c] = await db.insert(contentItems).values({
    productId: input.productId, kind: input.kind, title: input.title.trim(), body: input.body?.trim() || null,
    url: input.url?.trim() || null, publishAt: input.publishAt,
  }).returning();
  await db.insert(auditLog).values({ actorId: input.actorId, action: "content.create", subjectType: "content", subjectId: c!.id });
  return c!;
}

export async function removeContent(db: Db, input: { actorId: string; contentId: string }) {
  await requireAdmin(db, input.actorId);
  const [c] = await db.select().from(contentItems).where(eq(contentItems.id, input.contentId));
  if (!c) throw new AccessError("NOT_FOUND", "Conteúdo não encontrado");
  if (c.kind === "FILE") throw new AccessError("INVALID", "Arquivos são geridos à parte");
  await db.delete(contentItems).where(eq(contentItems.id, c.id));
  await db.insert(auditLog).values({ actorId: input.actorId, action: "content.remove", subjectType: "content", subjectId: c.id });
}

export async function listContent(db: Db) {
  return db.select({ c: contentItems, product: products }).from(contentItems)
    .innerJoin(products, eq(products.id, contentItems.productId)).orderBy(desc(contentItems.publishAt)).limit(100);
}

/** Registra um PDF já enviado ao storage privado como arquivo do produto. */
export async function registerFile(db: Db, input: { actorId: string; productId: string; title: string; storageKey: string }) {
  await requireAdmin(db, input.actorId);
  if (!input.title.trim()) throw new AccessError("INVALID", "Informe o nome do arquivo");
  if (!input.storageKey.startsWith("ebook/")) throw new AccessError("INVALID", "Arquivo inválido");
  const [c] = await db.insert(contentItems).values({
    productId: input.productId, kind: "FILE", title: input.title.trim(), storageKey: input.storageKey,
  }).returning();
  await db.insert(auditLog).values({ actorId: input.actorId, action: "content.file", subjectType: "content", subjectId: c!.id });
  return c!;
}

/** Quem está em cada grupo agora (produtos em grupo), para a equipe conferir. */
export async function listGroupMembers(db: Db, now: Date) {
  const groups = await db.select().from(products).where(inArray(products.kind, ["STUDY_GROUP", "MENTORING_GROUP"])).orderBy(asc(products.sortOrder));
  const out = [];
  for (const g of groups) {
    const ents = await db.select({ e: entitlements, user: users, cohort: cohorts }).from(entitlements)
      .innerJoin(users, eq(users.id, entitlements.userId))
      .leftJoin(cohorts, eq(cohorts.id, entitlements.cohortId))
      .where(eq(entitlements.productId, g.id));
    const active = ents.filter((x) => isEntitlementActive({
      id: x.e.id, userId: x.e.userId, productId: x.e.productId, status: x.e.status, startsAt: x.e.startsAt, expiresAt: x.e.expiresAt,
    }, now));
    out.push({ product: g, members: active.map((x) => ({ name: x.user.name, cohort: x.cohort?.name ?? null })) });
  }
  return out;
}
