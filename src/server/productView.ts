import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import {
  calendarEvents, contentItems, eventParticipants, products, sessionNotes, users,
} from "@/db/schema";
import { effectiveAccess } from "@/domain";
import { AccessError } from "./access";
import { notify } from "./notifications";
import { loadShowcaseInput } from "./showcase";
import type { Db } from "./types";

/**
 * Tudo que a tela de um produto precisa, já filtrado pelo que a pessoa pode ver.
 * Retorna null se a pessoa não tem acesso (a página volta para a vitrine).
 */
export async function getProductView(db: Db, userId: string, slug: string, now: Date, opts: { unlockAll?: boolean } = {}) {
  const [product] = await db.select().from(products).where(eq(products.slug, slug));
  if (!product || !product.active) return null;

  const snap = await loadShowcaseInput(db, userId, now, opts);
  const access = effectiveAccess(snap.entitlements, snap.products, userId, product.id, now);
  if (!access) return null;

  // Encontros: 1:1 só os da própria pessoa; grupo = todos os do produto/turma.
  const events = await db.select().from(calendarEvents).where(and(
    eq(calendarEvents.productId, product.id), eq(calendarEvents.status, "SCHEDULED"), gte(calendarEvents.endsAt, now),
  )).orderBy(asc(calendarEvents.startsAt)).limit(30);
  const mine = events.length
    ? await db.select().from(eventParticipants).where(and(
        eq(eventParticipants.userId, userId), inArray(eventParticipants.eventId, events.map((e) => e.id)),
        eq(eventParticipants.status, "BOOKED")))
    : [];
  const mineIds = new Set(mine.map((m) => m.eventId));
  const visibleEvents = events.filter((e) => e.type === "GROUP_MEETING" || mineIds.has(e.id));

  const notes = await db.select().from(sessionNotes).where(and(
    eq(sessionNotes.clientId, userId), eq(sessionNotes.productId, product.id), eq(sessionNotes.visibility, "CLIENT_VISIBLE"),
  )).orderBy(asc(sessionNotes.createdAt));

  const content = await db.select().from(contentItems).where(and(
    eq(contentItems.productId, product.id), lte(contentItems.publishAt, now),
  )).orderBy(asc(contentItems.publishAt));

  return {
    product, via: access.via, expiresAt: access.entitlement.expiresAt,
    events: visibleEvents, notes, content,
  };
}

/** A pessoa responde/conclui um exercício dela (e só dela). */
export async function completeExercise(
  db: Db, input: { userId: string; noteId: string; response: string; now: Date },
) {
  const [n] = await db.select().from(sessionNotes).where(eq(sessionNotes.id, input.noteId));
  if (!n || n.clientId !== input.userId || n.kind !== "EXERCISE" || n.visibility !== "CLIENT_VISIBLE")
    throw new AccessError("NOT_FOUND", "Exercício não encontrado");
  const response = input.response.trim();
  if (!response) throw new AccessError("INVALID", "Escreva sua resposta");
  await db.update(sessionNotes).set({ clientResponse: response, completedAt: input.now }).where(eq(sessionNotes.id, n.id));
  // Avisa a equipe (o sino dos admins) para ela ler a resposta em Administração → Pessoas.
  const [who] = await db.select().from(users).where(eq(users.id, input.userId));
  const [prod] = await db.select().from(products).where(eq(products.id, n.productId));
  const admins = await db.select().from(users).where(eq(users.role, "ADMIN"));
  for (const a of admins)
    await notify(db, {
      userId: a.id, kind: "BROADCAST", productId: n.productId, title: "Exercício respondido",
      body: `${who?.name ?? "Um cliente"} respondeu um exercício de ${prod?.name ?? "um produto"}.`,
      url: `/admin/pessoas?q=${encodeURIComponent(who?.email ?? "")}`, dedupeKey: `answered:${n.id}`,
    });
}
