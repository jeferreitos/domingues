import { and, eq, inArray } from "drizzle-orm";
import {
  accessRequests, auditLog, calendarEvents, contentDownloads, entitlements, eventParticipants, notifications,
  products, sessionNotes, users,
} from "@/db/schema";
import { notify } from "./notifications";
import type { Db } from "./types";

/**
 * Cópia dos dados da própria pessoa (LGPD: acesso/portabilidade).
 * Não inclui anotações marcadas como internas da equipe (STAFF_ONLY).
 */
export async function exportUserData(db: Db, userId: string, now: Date) {
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  if (!u) return null;
  const prods = await db.select().from(products);
  const name = (id: string) => prods.find((p) => p.id === id)?.name ?? id;
  const ents = await db.select().from(entitlements).where(eq(entitlements.userId, userId));
  const reqs = await db.select().from(accessRequests).where(eq(accessRequests.userId, userId));
  const parts = await db.select().from(eventParticipants).where(eq(eventParticipants.userId, userId));
  const evs = parts.length ? await db.select().from(calendarEvents).where(inArray(calendarEvents.id, parts.map((p) => p.eventId))) : [];
  const notes = await db.select().from(sessionNotes).where(and(eq(sessionNotes.clientId, userId), eq(sessionNotes.visibility, "CLIENT_VISIBLE")));
  const notifs = await db.select().from(notifications).where(eq(notifications.userId, userId));
  const dl = await db.select().from(contentDownloads).where(eq(contentDownloads.userId, userId));
  return {
    geradoEm: now.toISOString(),
    cadastro: { nome: u.name, email: u.email, telefone: u.phone, criadoEm: u.createdAt },
    acessos: ents.map((e) => ({ produto: name(e.productId), de: e.startsAt, ate: e.expiresAt, situacao: e.status })),
    pedidos: reqs.map((r) => ({ produto: name(r.productId), situacao: r.status, em: r.createdAt })),
    encontros: parts.map((p) => {
      const e = evs.find((x) => x.id === p.eventId);
      return { titulo: e?.title, produto: e?.productId ? name(e.productId) : null, inicio: e?.startsAt, presenca: p.status };
    }),
    exerciciosEAnotacoes: notes.map((n) => ({
      produto: name(n.productId), tipo: n.kind, texto: n.body, prazo: n.dueAt, suaResposta: n.clientResponse, em: n.createdAt,
    })),
    avisos: notifs.map((n) => ({ titulo: n.title, texto: n.body, em: n.sendAt })),
    downloads: dl.map((d) => ({ arquivo: d.contentId, em: d.at })),
  };
}

/**
 * Pedido de exclusão: a equipe é avisada e decide com a pessoa (pode haver dado que a lei manda guardar
 * ou acesso pago em andamento). Não apaga sozinho.
 */
export async function requestDeletion(db: Db, userId: string, now: Date) {
  const [u] = await db.select().from(users).where(eq(users.id, userId));
  if (!u) return;
  const admins = await db.select().from(users).where(eq(users.role, "ADMIN"));
  const day = now.toISOString().slice(0, 10);
  for (const a of admins)
    await notify(db, {
      userId: a.id, kind: "BROADCAST", title: "Pedido de exclusão de conta (LGPD)",
      body: `${u.name} <${u.email}> pediu para excluir a conta e os dados. Combine com a pessoa e atenda em até 15 dias.`,
      url: `/admin/pessoas?q=${encodeURIComponent(u.email)}`, dedupeKey: `deletion:${u.id}:${day}`,
    });
  await db.insert(auditLog).values({ actorId: userId, action: "privacy.deletion_request", subjectType: "user", subjectId: userId });
}
