import { beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import * as schema from "@/db/schema";
import { buildShowcase, canPurchase } from "@/domain";
import { PRODUCT_SEEDS } from "@/catalog/products.seed";
import { decideAccessRequest, grantEntitlementManual, requestAccess, revokeEntitlement, AccessError } from "./access";
import { loadShowcaseInput } from "./showcase";
import type { Db } from "./types";

const now = new Date("2026-03-10T12:00:00Z");
let db: Db;
const ids: Record<string, string> = {};
let admin: string, client: string, client2: string;

beforeEach(async () => {
  const pg = new PGlite();
  const d = drizzle(pg, { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  db = d as unknown as Db;
  const u = await db.insert(schema.users).values([
    { name: "Keisy", email: "k@x.com", phone: "+5521900000001", role: "ADMIN" },
    { name: "Ana", email: "a@x.com", phone: "+5521900000002" },
    { name: "Bia", email: "b@x.com", phone: "+5521900000003" },
  ]).returning();
  [admin, client, client2] = u.map((x) => x.id) as [string, string, string];
  const ps = await db.insert(schema.products).values(PRODUCT_SEEDS.map((s, i) => ({
    slug: s.slug, name: s.name, kind: s.kind, acquisition: s.acquisition, grantsMembership: s.grantsMembership,
    includesAllProducts: s.includesAllProducts ?? false, expiryPolicy: s.expiryPolicy, expiryDays: s.expiryDays ?? null, sortOrder: i,
  }))).returning();
  for (const p of ps) ids[p.slug] = p.id;
  await db.insert(schema.productPrices).values([
    { productId: ids["terapia"]!, audience: "VISITOR", amountCents: 20000, validFrom: new Date("2026-01-01T00:00:00Z") },
    { productId: ids["terapia"]!, audience: "MEMBER", amountCents: 15000, validFrom: new Date("2026-01-01T00:00:00Z") },
    { productId: ids["jornada-d7"]!, audience: "VISITOR", amountCents: 100000, validFrom: new Date("2026-01-01T00:00:00Z") },
  ]);
});

const grant = (productId: string, extra = {}) =>
  grantEntitlementManual(db, { actorId: admin, userId: client, productId, now, ...extra });

describe("liberação manual", () => {
  it("só administrador libera", async () => {
    await expect(grantEntitlementManual(db, { actorId: client2, userId: client, productId: ids["terapia"]!, now }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("libera, audita e notifica; vitrine passa a mostrar OWNED", async () => {
    const e = await grant(ids["jornada-d7"]!);
    expect(e.expiresAt).toEqual(new Date(now.getTime() + 49 * 86_400_000)); // 7 semanas
    expect((await db.select().from(schema.auditLog))[0]).toMatchObject({ action: "entitlement.grant", actorId: admin });
    expect((await db.select().from(schema.notifications))[0]).toMatchObject({ kind: "ACCESS_GRANTED", userId: client });
    const s = buildShowcase(await loadShowcaseInput(db, client, now));
    expect(s.get(ids["jornada-d7"]!)).toMatchObject({ state: "OWNED", via: "DIRECT" });
    // D7 individual libera tudo
    expect(s.get(ids["terapia"]!)).toMatchObject({ state: "OWNED", via: "INCLUDED" });
  });
  it("não duplica acesso direto", async () => {
    await grant(ids["terapia"]!);
    await expect(grant(ids["terapia"]!)).rejects.toMatchObject({ code: "CONFLICT" });
  });
  it("produto de turma exige turma ou data", async () => {
    await expect(grant(ids["d7-grupo"]!)).rejects.toMatchObject({ code: "INVALID" });
    const [c] = await db.insert(schema.cohorts).values({
      productId: ids["d7-grupo"]!, name: "Turma 1", startsAt: now, endsAt: new Date("2026-05-01T00:00:00Z"),
    }).returning();
    const e = await grant(ids["d7-grupo"]!, { cohortId: c!.id });
    expect(e.expiresAt).toEqual(new Date("2026-05-01T00:00:00Z"));
    await expect(grantEntitlementManual(db, { actorId: admin, userId: client2, productId: ids["terapia"]!, now, cohortId: c!.id }))
      .rejects.toMatchObject({ code: "INVALID" });
  });
  it("revogar exige motivo e bloqueia o acesso", async () => {
    const e = await grant(ids["terapia"]!);
    await expect(revokeEntitlement(db, { actorId: admin, entitlementId: e.id, reason: " ", now })).rejects.toBeInstanceOf(AccessError);
    await revokeEntitlement(db, { actorId: admin, entitlementId: e.id, reason: "Pedido do cliente", now });
    const s = buildShowcase(await loadShowcaseInput(db, client, now));
    expect(s.get(ids["terapia"]!)?.state).toBe("BUYABLE");
    await expect(revokeEntitlement(db, { actorId: admin, entitlementId: e.id, reason: "x", now })).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

describe("produto fechado: pedido → aprovação → compra", () => {
  it("fluxo completo", async () => {
    const d7 = ids["jornada-d7"]!;
    let s = await loadShowcaseInput(db, client, now);
    expect(buildShowcase(s).get(d7)?.state).toBe("GATED_LOCKED");
    expect(canPurchase(s, d7)).toMatchObject({ ok: false, reason: "GATED_NOT_APPROVED" });

    const r1 = await requestAccess(db, { userId: client, productId: d7, message: "Quero a jornada" });
    const r2 = await requestAccess(db, { userId: client, productId: d7 }); // idempotente
    expect(r2.id).toBe(r1.id);
    s = await loadShowcaseInput(db, client, now);
    expect(buildShowcase(s).get(d7)?.state).toBe("GATED_PENDING");

    await expect(decideAccessRequest(db, { actorId: client2, requestId: r1.id, decision: "APPROVED", now }))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    await decideAccessRequest(db, { actorId: admin, requestId: r1.id, decision: "APPROVED", now });
    s = await loadShowcaseInput(db, client, now);
    expect(buildShowcase(s).get(d7)?.state).toBe("GATED_APPROVED");
    expect(canPurchase(s, d7)).toMatchObject({ ok: true });
    await expect(decideAccessRequest(db, { actorId: admin, requestId: r1.id, decision: "REJECTED", now }))
      .rejects.toMatchObject({ code: "CONFLICT" });
    const audit = await db.select().from(schema.auditLog).where(eq(schema.auditLog.subjectId, r1.id));
    expect(audit[0]?.action).toBe("access_request.approved");
  });
  it("produto aberto não aceita pedido", async () => {
    await expect(requestAccess(db, { userId: client, productId: ids["terapia"]! })).rejects.toMatchObject({ code: "INVALID" });
  });
});

import { listForUser, markAllRead, markRead, notify, scheduleEventReminders } from "./notifications";

describe("avisos dentro do app", () => {
  it("só aparece o que já venceu; ler zera o contador; não lê aviso de outra pessoa", async () => {
    await notify(db, { userId: client, kind: "SCHEDULE", title: "Aula hoje", body: "20h", sendAt: new Date("2026-03-10T10:00:00Z") });
    await notify(db, { userId: client, kind: "SCHEDULE", title: "Futuro", body: "x", sendAt: new Date("2026-03-20T10:00:00Z") });
    await notify(db, { userId: client2, kind: "SCHEDULE", title: "De outra", body: "x", sendAt: new Date("2026-03-10T10:00:00Z") });
    let r = await listForUser(db, client, now);
    expect(r.items.map((i) => i.title)).toEqual(["Aula hoje"]);
    expect(r.unreadCount).toBe(1);
    const other = (await listForUser(db, client2, now)).items[0]!;
    await markRead(db, client, other.id, now); // tentativa de ler aviso alheio
    expect((await listForUser(db, client2, now)).unreadCount).toBe(1);
    await markAllRead(db, client, now);
    r = await listForUser(db, client, now);
    expect(r.unreadCount).toBe(0);
  });
  it("dedupeKey impede aviso duplicado", async () => {
    const n = { userId: client, kind: "SCHEDULE" as const, title: "t", body: "b", dedupeKey: "k1" };
    await notify(db, n); await notify(db, n);
    expect((await listForUser(db, client, new Date("2030-01-01"))).items).toHaveLength(1);
  });
  it("lembretes de evento: 24h e 1h, só no futuro, sem duplicar", async () => {
    const [ev] = await db.insert(schema.calendarEvents).values({
      type: "GROUP_MEETING", title: "D7 em grupo", productId: ids["d7-grupo"]!,
      startsAt: new Date("2026-03-11T23:00:00Z"), endsAt: new Date("2026-03-12T00:00:00Z"),
    }).returning();
    await db.insert(schema.eventParticipants).values([{ eventId: ev!.id, userId: client }, { eventId: ev!.id, userId: client2 }]);
    expect(await scheduleEventReminders(db, ev!.id, [24, 1], now)).toBe(4);
    await scheduleEventReminders(db, ev!.id, [24, 1], now); // reexecução
    const all = await db.select().from(schema.notifications);
    expect(all).toHaveLength(4);
    // no instante do lembrete de 24h só ele está disponível
    const at24 = new Date("2026-03-10T23:00:00Z");
    expect((await listForUser(db, client, at24)).items).toHaveLength(1);
  });
});

import { ensureAppUser } from "./appUser";

describe("vínculo conta Supabase ↔ users", () => {
  it("cria na primeira vez e reaproveita nas próximas", async () => {
    const a = await ensureAppUser(db, { id: "00000000-0000-0000-0000-0000000000a1", email: "Nova@X.com", emailVerified: true, name: "Nova" });
    const b = await ensureAppUser(db, { id: "00000000-0000-0000-0000-0000000000a1", email: "nova@x.com", emailVerified: true });
    expect(b.id).toBe(a.id);
    expect(a.email).toBe("nova@x.com");
    expect(a.role).toBe("CLIENT");
  });
  it("vincula cliente existente pelo e-mail só se verificado", async () => {
    const auth = "00000000-0000-0000-0000-0000000000b2";
    await expect(ensureAppUser(db, { id: auth, email: "a@x.com", emailVerified: false })).rejects.toThrow();
    const u = await ensureAppUser(db, { id: auth, email: "a@x.com", emailVerified: true });
    expect(u.id).toBe(client); // a mesma Ana pré-existente
  });
  it("não rouba conta já vinculada a outra identidade", async () => {
    await ensureAppUser(db, { id: "00000000-0000-0000-0000-0000000000c3", email: "a@x.com", emailVerified: true });
    await expect(ensureAppUser(db, { id: "00000000-0000-0000-0000-0000000000d4", email: "a@x.com", emailVerified: true })).rejects.toThrow();
  });
});

import { createCohort, listAccessRequests, listPeople, listPrices, setPrice } from "./admin";

describe("painel de administração", () => {
  it("lista pedidos abertos e pessoas com acessos ativos", async () => {
    await requestAccess(db, { userId: client, productId: ids["jornada-d7"]! });
    const open = await listAccessRequests(db, { onlyOpen: true });
    expect(open).toHaveLength(1);
    expect(open[0]!.user.email).toBe("a@x.com");
    await grantEntitlementManual(db, { actorId: admin, userId: client, productId: ids["terapia"]!, now });
    const all = await listPeople(db, now);
    expect(all.find((p) => p.user.id === client)!.active.map((a) => a.productName)).toEqual(["Terapia"]);
    expect((await listPeople(db, now, "bia")).map((p) => p.user.id)).toEqual([client2]);
  });
  it("preço: só admin; guarda histórico; null retira; mesmo valor não duplica", async () => {
    const t = ids["terapia"]!;
    await expect(setPrice(db, { actorId: client, productId: t, audience: "VISITOR", amountCents: 100, now })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(setPrice(db, { actorId: admin, productId: t, audience: "VISITOR", amountCents: -5, now })).rejects.toMatchObject({ code: "INVALID" });
    const later = new Date("2026-03-11T12:00:00Z");
    await setPrice(db, { actorId: admin, productId: t, audience: "VISITOR", amountCents: 25000, now: later });
    await setPrice(db, { actorId: admin, productId: t, audience: "VISITOR", amountCents: 25000, now: later }); // igual: ignora
    let row = (await listPrices(db, later)).find((r) => r.product.id === t)!;
    expect(row.visitorCents).toBe(25000);
    expect(row.memberCents).toBe(15000);
    // histórico: o preço antigo continua valendo para o passado
    expect((await listPrices(db, now)).find((r) => r.product.id === t)!.visitorCents).toBe(20000);
    await setPrice(db, { actorId: admin, productId: t, audience: "MEMBER", amountCents: null, now: later });
    row = (await listPrices(db, new Date("2026-03-12T00:00:00Z"))).find((r) => r.product.id === t)!;
    expect(row.memberCents).toBeNull();
    const logs = (await db.select().from(schema.auditLog)).filter((l) => l.action === "price.set");
    expect(logs).toHaveLength(2);
  });
  it("turmas: valida datas", async () => {
    await expect(createCohort(db, { actorId: admin, productId: ids["d7-grupo"]!, name: "T1", startsAt: now, endsAt: now })).rejects.toMatchObject({ code: "INVALID" });
    const c = await createCohort(db, { actorId: admin, productId: ids["d7-grupo"]!, name: " T1 ", startsAt: now, endsAt: new Date("2026-06-01T00:00:00Z"), capacity: 20 });
    expect(c.name).toBe("T1");
  });
});

import { completeExercise, getProductView } from "./productView";

describe("tela de dentro do produto", () => {
  const mkNote = (clientId: string, over = {}) => db.insert(schema.sessionNotes).values({
    clientId, productId: ids["terapia"]!, authorId: admin, body: "Respire", kind: "EXERCISE", ...over }).returning();

  it("sem acesso => null; com acesso => vê só o que é dele", async () => {
    expect(await getProductView(db, client, "terapia", now)).toBeNull();
    await grant(ids["terapia"]!);
    await db.insert(schema.sessionNotes).values([
      { clientId: client, productId: ids["terapia"]!, authorId: admin, body: "visível", visibility: "CLIENT_VISIBLE" },
      { clientId: client, productId: ids["terapia"]!, authorId: admin, body: "clínica privada", visibility: "STAFF_ONLY" },
      { clientId: client2, productId: ids["terapia"]!, authorId: admin, body: "de outra pessoa" },
    ]);
    const [mine, other] = await db.insert(schema.calendarEvents).values([
      { type: "SESSION", title: "Sessão", productId: ids["terapia"]!, startsAt: new Date("2026-03-12T17:00:00Z"), endsAt: new Date("2026-03-12T18:00:00Z") },
      { type: "SESSION", title: "Sessão de outra", productId: ids["terapia"]!, startsAt: new Date("2026-03-13T17:00:00Z"), endsAt: new Date("2026-03-13T18:00:00Z") },
    ]).returning();
    await db.insert(schema.eventParticipants).values([{ eventId: mine!.id, userId: client }, { eventId: other!.id, userId: client2 }]);
    const v = (await getProductView(db, client, "terapia", now))!;
    expect(v.notes.map((n) => n.body)).toEqual(["visível"]);
    expect(v.events.map((e) => e.title)).toEqual(["Sessão"]);
  });
  it("encontros de grupo aparecem para quem tem o produto; passados não", async () => {
    await grant(ids["estudo-biblico"]!);
    await db.insert(schema.calendarEvents).values([
      { type: "GROUP_MEETING", title: "Aula futura", productId: ids["estudo-biblico"]!, startsAt: new Date("2026-03-11T23:00:00Z"), endsAt: new Date("2026-03-12T00:00:00Z") },
      { type: "GROUP_MEETING", title: "Aula passada", productId: ids["estudo-biblico"]!, startsAt: new Date("2026-03-01T23:00:00Z"), endsAt: new Date("2026-03-02T00:00:00Z") },
    ]);
    expect((await getProductView(db, client, "estudo-biblico", now))!.events.map((e) => e.title)).toEqual(["Aula futura"]);
  });
  it("acesso incluído (D7 individual) abre os outros produtos", async () => {
    await grant(ids["jornada-d7"]!);
    expect((await getProductView(db, client, "ebook", now))!.via).toBe("INCLUDED");
  });
  it("exercício: só o dono responde; resposta vazia é recusada", async () => {
    const [n] = await mkNote(client);
    await expect(completeExercise(db, { userId: client2, noteId: n!.id, response: "x", now })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(completeExercise(db, { userId: client, noteId: n!.id, response: "  ", now })).rejects.toMatchObject({ code: "INVALID" });
    await completeExercise(db, { userId: client, noteId: n!.id, response: "Feito", now });
    const [after] = await db.select().from(schema.sessionNotes).where(eq(schema.sessionNotes.id, n!.id));
    expect(after).toMatchObject({ clientResponse: "Feito" });
    expect(after!.completedAt).not.toBeNull();
    const [priv] = await mkNote(client, { visibility: "STAFF_ONLY" });
    await expect(completeExercise(db, { userId: client, noteId: priv!.id, response: "x", now })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

import { addContent, addNote, cancelEvent, createEvents, listUpcomingEvents, removeContent } from "./adminContent";

describe("painel de conteúdo", () => {
  const base = { startDate: "2026-03-11", time: "20:00", durationMin: 60, now: new Date("2026-03-10T12:00:00Z") };
  it("série de grupo inscreve quem tem acesso e agenda lembretes", async () => {
    await grant(ids["d7-grupo"]!, { expiresAt: new Date("2026-12-31T00:00:00Z") });
    const r = await createEvents(db, { ...base, actorId: admin, productId: ids["d7-grupo"]!, title: "Encontro", weeks: 2, weekdays: [2, 4] });
    expect(r.count).toBe(4);
    expect(r.participants).toBe(1);
    const evs = await listUpcomingEvents(db, base.now);
    expect(evs).toHaveLength(4);
    expect(evs[0]!.people).toEqual(["Ana"]);
    const rem = await db.select().from(schema.notifications);
    expect(rem.length).toBeGreaterThanOrEqual(4);
  });
  it("1:1 exige a pessoa", async () => {
    await expect(createEvents(db, { ...base, actorId: admin, productId: ids["terapia"]!, title: "Sessão" })).rejects.toThrow(AccessError);
    const r = await createEvents(db, { ...base, actorId: admin, productId: ids["terapia"]!, title: "Sessão", userId: client });
    expect(r.participants).toBe(1);
  });
  it("só admin e cancelar avisa e remove lembretes", async () => {
    await expect(createEvents(db, { ...base, actorId: client, productId: ids["terapia"]!, title: "x", userId: client })).rejects.toThrow(AccessError);
    const r = await createEvents(db, { ...base, actorId: admin, productId: ids["terapia"]!, title: "Sessão", userId: client });
    await cancelEvent(db, { actorId: admin, eventId: r.ids[0]!, now: base.now });
    const left = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, client));
    expect(left.some((n) => n.title === "Encontro cancelado")).toBe(true);
    expect(left.some((n) => n.dedupeKey?.startsWith("reminder:"))).toBe(false);
    await expect(cancelEvent(db, { actorId: admin, eventId: r.ids[0]!, now: base.now })).rejects.toThrow(AccessError);
  });
  it("exercício visível avisa; interno não", async () => {
    await addNote(db, { actorId: admin, clientId: client, productId: ids["terapia"]!, kind: "EXERCISE", visibility: "CLIENT_VISIBLE", body: "Respire" });
    await addNote(db, { actorId: admin, clientId: client, productId: ids["terapia"]!, kind: "NOTE", visibility: "STAFF_ONLY", body: "interno" });
    const n = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, client));
    expect(n).toHaveLength(1);
  });
  it("materiais: valida link e remove", async () => {
    const p = { actorId: admin, productId: ids["estudo-biblico"]!, kind: "DEVOTIONAL" as const, title: "Dia 1", publishAt: base.now, now: base.now };
    await expect(addContent(db, { ...p, url: "javascript:x" })).rejects.toThrow(AccessError);
    const c = await addContent(db, { ...p, url: "https://x.com/a" });
    await removeContent(db, { actorId: admin, contentId: c.id });
  });
});

describe("admin vê tudo liberado", () => {
  it("unlockAll libera produtos fechados sem gravar acesso", async () => {
    const { buildShowcase } = await import("@/domain");
    const input = await loadShowcaseInput(db, admin, now, { unlockAll: true });
    const sc = buildShowcase(input);
    expect([...sc.values()].every((s) => s.state === "OWNED")).toBe(true);
    const saved = await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, admin));
    expect(saved).toHaveLength(0);
    const normal = buildShowcase(await loadShowcaseInput(db, admin, now));
    expect([...normal.values()].some((s) => s.state !== "OWNED")).toBe(true);
  });
});

import { exportUserData, requestDeletion } from "./privacy";

describe("privacidade (LGPD)", () => {
  it("exporta os dados da pessoa sem anotações internas", async () => {
    await addNote(db, { actorId: admin, clientId: client, productId: ids["terapia"]!, kind: "NOTE", visibility: "CLIENT_VISIBLE", body: "visivel" });
    await addNote(db, { actorId: admin, clientId: client, productId: ids["terapia"]!, kind: "NOTE", visibility: "STAFF_ONLY", body: "segredo interno" });
    const d = await exportUserData(db, client, now);
    expect(d!.cadastro.email).toBe("a@x.com");
    const txt = JSON.stringify(d);
    expect(txt).toContain("visivel");
    expect(txt).not.toContain("segredo interno");
  });
  it("pedido de exclusão avisa admins uma vez por dia", async () => {
    await requestDeletion(db, client, now);
    await requestDeletion(db, client, now);
    const n = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, admin));
    expect(n.filter((x) => x.title.includes("exclusão"))).toHaveLength(1);
  });
});

import { listGroupMembers } from "./adminContent";

describe("grupos: quem entra depois e turmas", () => {
  const nowG = new Date("2026-03-10T12:00:00Z");
  const mk = (cohortId?: string) => createEvents(db, { actorId: admin, productId: ids["estudo-biblico"]!, title: "Estudo", startDate: "2026-03-17", time: "20:00", durationMin: 60, weeks: 1, cohortId, now: nowG });
  it("quem ganha acesso depois entra nos encontros já marcados; ao perder, sai", async () => {
    await mk();
    const ent = await grant(ids["estudo-biblico"]!);
    const [ev] = await db.select().from(schema.calendarEvents);
    const parts = await db.select().from(schema.eventParticipants).where(eq(schema.eventParticipants.eventId, ev!.id));
    expect(parts.map((p) => p.userId)).toEqual([client]);
    const rem = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, client));
    expect(rem.some((n) => n.dedupeKey?.startsWith("reminder:"))).toBe(true);
    expect((await listGroupMembers(db, nowG)).find((g) => g.product.slug === "estudo-biblico")!.members).toHaveLength(1);
    await revokeEntitlement(db, { actorId: admin, entitlementId: ent.id, reason: "teste", now: nowG });
    expect(await db.select().from(schema.eventParticipants)).toHaveLength(0);
    const rem2 = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, client));
    expect(rem2.some((n) => n.dedupeKey?.startsWith("reminder:"))).toBe(false);
  });
  it("encontro de turma só inscreve quem é da turma", async () => {
    const t1 = await createCohort(db, { actorId: admin, productId: ids["d7-grupo"]!, name: "T1", startsAt: new Date("2026-03-01T00:00:00Z"), endsAt: new Date("2026-06-01T00:00:00Z") });
    const t2 = await createCohort(db, { actorId: admin, productId: ids["d7-grupo"]!, name: "T2", startsAt: new Date("2026-03-01T00:00:00Z"), endsAt: new Date("2026-06-01T00:00:00Z") });
    await grantEntitlementManual(db, { actorId: admin, userId: client, productId: ids["d7-grupo"]!, cohortId: t1.id, now: nowG });
    await grantEntitlementManual(db, { actorId: admin, userId: client2, productId: ids["d7-grupo"]!, cohortId: t2.id, now: nowG });
    const r = await createEvents(db, { actorId: admin, productId: ids["d7-grupo"]!, title: "D7 T1", startDate: "2026-03-17", time: "20:00", durationMin: 60, cohortId: t1.id, now: nowG });
    expect(r.participants).toBe(1);
    const parts = await db.select().from(schema.eventParticipants);
    expect(parts.map((p) => p.userId)).toEqual([client]);
    await expect(createEvents(db, { actorId: admin, productId: ids["estudo-biblico"]!, title: "x", startDate: "2026-03-17", time: "20:00", durationMin: 60, cohortId: t1.id, now: nowG })).rejects.toThrow(AccessError);
  });
});

import { resolveAudience, sendAnnouncement, sendExpiryWarnings } from "./announcements";

describe("avisos da equipe", () => {
  it("envia para quem tem o produto, com prévia igual ao envio, e só admin envia", async () => {
    await grant(ids["terapia"]!);
    const aud = { kind: "PRODUCT" as const, productId: ids["terapia"]! };
    expect((await resolveAudience(db, aud, now)).map((p) => p.id)).toEqual([client]);
    await expect(sendAnnouncement(db, { actorId: client, audience: aud, title: "x", body: "y", now })).rejects.toThrow(AccessError);
    const r = await sendAnnouncement(db, { actorId: admin, audience: aud, title: "Aula hoje", body: "20h no Zoom", now });
    expect(r.count).toBe(1);
    const n = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, client));
    expect(n.some((x) => x.title === "Aula hoje")).toBe(true);
    await expect(sendAnnouncement(db, { actorId: admin, audience: { kind: "ALL" }, title: "", body: "y", now })).rejects.toThrow(AccessError);
  });
  it("aviso de vencimento 3 dias antes, uma vez só", async () => {
    await db.update(schema.products).set({ expiryWarningDays: 3 });
    await grant(ids["terapia"]!, { expiresAt: new Date("2026-03-12T12:00:00Z") });
    await grant(ids["estudo-biblico"]!, { expiresAt: new Date("2026-04-30T12:00:00Z") });
    expect(await sendExpiryWarnings(db, now)).toBe(1);
    await sendExpiryWarnings(db, now);
    const n = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, client));
    expect(n.filter((x) => x.title === "Seu acesso está acabando")).toHaveLength(1);
  });
});

describe("resposta do exercício chega à equipe", () => {
  it("avisa os admins e aparece em Pessoas", async () => {
    const n = await addNote(db, { actorId: admin, clientId: client, productId: ids["terapia"]!, kind: "EXERCISE", visibility: "CLIENT_VISIBLE", body: "Respire" });
    await completeExercise(db, { userId: client, noteId: n.id, response: "Fiz todo dia", now });
    const av = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, admin));
    expect(av.some((x) => x.title === "Exercício respondido")).toBe(true);
    const p = (await listPeople(db, now)).find((x) => x.user.id === client)!;
    expect(p.exercises[0]!.response).toBe("Fiz todo dia");
  });
});
