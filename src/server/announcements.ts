import { eq, inArray } from "drizzle-orm";
import { auditLog, entitlements, products, users } from "@/db/schema";
import { expiringSoon, isEntitlementActive } from "@/domain";
import { AccessError } from "./access";
import { notify } from "./notifications";
import type { Db } from "./types";

export type Audience = { kind: "ALL" } | { kind: "PRODUCT"; productId: string } | { kind: "USER"; userId: string };

async function requireAdmin(db: Db, actorId: string) {
  const [a] = await db.select().from(users).where(eq(users.id, actorId));
  if (!a || a.role !== "ADMIN") throw new AccessError("FORBIDDEN", "Apenas administradores");
}

/** Quem receberia o aviso (para mostrar a contagem antes de enviar). */
export async function resolveAudience(db: Db, audience: Audience, now: Date): Promise<{ id: string; name: string }[]> {
  if (audience.kind === "USER") {
    const [u] = await db.select().from(users).where(eq(users.id, audience.userId));
    return u ? [{ id: u.id, name: u.name }] : [];
  }
  if (audience.kind === "ALL") {
    const all = await db.select().from(users).where(eq(users.role, "CLIENT"));
    return all.filter((u) => !u.deletedAt).map((u) => ({ id: u.id, name: u.name }));
  }
  const ents = await db.select().from(entitlements).where(eq(entitlements.productId, audience.productId));
  const ids = [...new Set(ents.filter((e) => isEntitlementActive({
    id: e.id, userId: e.userId, productId: e.productId, status: e.status, startsAt: e.startsAt, expiresAt: e.expiresAt,
  }, now)).map((e) => e.userId))];
  if (!ids.length) return [];
  const us = await db.select().from(users).where(inArray(users.id, ids));
  return us.filter((u) => !u.deletedAt).map((u) => ({ id: u.id, name: u.name }));
}

/** Aviso escrito pela equipe (texto livre) para uma pessoa, um produto ou todos os clientes. */
export async function sendAnnouncement(
  db: Db, input: { actorId: string; audience: Audience; title: string; body: string; url?: string; now: Date },
) {
  await requireAdmin(db, input.actorId);
  const title = input.title.trim(), body = input.body.trim();
  if (!title || !body) throw new AccessError("INVALID", "Escreva o título e o texto do aviso");
  if (title.length > 80 || body.length > 400) throw new AccessError("INVALID", "Aviso muito longo (título até 80, texto até 400 caracteres)");
  const people = await resolveAudience(db, input.audience, input.now);
  if (!people.length) throw new AccessError("INVALID", "Ninguém vai receber este aviso");
  const key = `broadcast:${crypto.randomUUID()}`;
  for (const p of people)
    await notify(db, {
      userId: p.id, kind: "BROADCAST", title, body, url: input.url || null,
      productId: input.audience.kind === "PRODUCT" ? input.audience.productId : null, dedupeKey: key,
    });
  await db.insert(auditLog).values({
    actorId: input.actorId, action: "announcement.send", subjectType: input.audience.kind, subjectId: key,
    meta: { title, count: people.length },
  });
  return { count: people.length };
}

/**
 * Aviso automático antes do acesso acabar (janela = products.expiry_warning_days, 3 dias).
 * Idempotente: um aviso por acesso (dedupeKey), pode rodar todo dia sem repetir.
 */
export async function sendExpiryWarnings(db: Db, now: Date) {
  const prods = await db.select().from(products);
  const ents = await db.select().from(entitlements).where(eq(entitlements.status, "ACTIVE"));
  const soon = expiringSoon(
    ents.map((e) => ({ id: e.id, userId: e.userId, productId: e.productId, status: e.status, startsAt: e.startsAt, expiresAt: e.expiresAt })),
    prods.map((p) => ({
      id: p.id, slug: p.slug, acquisition: p.acquisition, grantsMembership: p.grantsMembership,
      includesAllProducts: p.includesAllProducts, expiryPolicy: p.expiryPolicy, expiryDays: p.expiryDays,
      expiryDate: p.expiryDate, expiryWarningDays: p.expiryWarningDays, active: p.active,
    })),
    now,
  );
  for (const e of soon) {
    const p = prods.find((x) => x.id === e.productId)!;
    const when = e.expiresAt!.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    await notify(db, {
      userId: e.userId, kind: "ACCESS_EXPIRING", productId: e.productId,
      title: "Seu acesso está acabando", body: `${p.name} termina em ${when}. Fale com a equipe para renovar.`,
      url: `/produto/${p.slug}`, dedupeKey: `expiring:${e.id}`,
    });
  }
  return soon.length;
}
