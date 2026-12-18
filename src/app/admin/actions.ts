"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AccessError, decideAccessRequest, grantEntitlementManual, revokeEntitlement } from "@/server/access";
import { createCohort, setPrice } from "@/server/admin";
import { sendAnnouncement, type Audience } from "@/server/announcements";
import { addContent, addNote, cancelEvent, createEvents, removeContent } from "@/server/adminContent";
import { requireAdminUser } from "@/server/session";
import { endOfDayBR, parseBRLToCents, startOfDayBR } from "@/lib/format";

const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Executa e volta para a página com aviso de sucesso ou o motivo do erro. */
async function run(path: string, ok: string, fn: () => Promise<unknown>): Promise<never> {
  let qs: URLSearchParams;
  try { await fn(); qs = new URLSearchParams({ ok }); }
  catch (e) { qs = new URLSearchParams({ erro: e instanceof AccessError ? e.message : "Algo deu errado. Tente de novo." }); }
  revalidatePath("/admin", "layout");
  redirect(`${path}?${qs}`);
}

export async function decidirPedido(form: FormData) {
  const { db, user } = await requireAdminUser();
  const decision = val(form, "decisao") === "aprovar" ? "APPROVED" : "REJECTED";
  await run("/admin", decision === "APPROVED" ? "Pedido aprovado." : "Pedido recusado.", () =>
    decideAccessRequest(db, { actorId: user.id, requestId: val(form, "id"), decision, note: val(form, "nota") || undefined, now: new Date() }));
}

export async function liberarAcesso(form: FormData) {
  const { db, user } = await requireAdminUser();
  const venc = val(form, "vencimento");
  await run("/admin/pessoas", "Acesso liberado.", () =>
    grantEntitlementManual(db, {
      actorId: user.id, userId: val(form, "userId"), productId: val(form, "productId"), now: new Date(),
      note: val(form, "nota") || undefined,
      cohortId: val(form, "turmaId") || undefined,
      expiresAt: venc ? endOfDayBR(venc) : undefined,
    }));
}

export async function revogarAcesso(form: FormData) {
  const { db, user } = await requireAdminUser();
  await run("/admin/pessoas", "Acesso removido.", () =>
    revokeEntitlement(db, { actorId: user.id, entitlementId: val(form, "id"), reason: val(form, "motivo"), now: new Date() }));
}

export async function salvarPrecos(form: FormData) {
  const { db, user } = await requireAdminUser();
  const productId = val(form, "productId");
  const visitor = parseBRLToCents(val(form, "visitante"));
  const member = parseBRLToCents(val(form, "membro"));
  await run("/admin/precos", "Preços salvos.", async () => {
    if (Number.isNaN(visitor) || Number.isNaN(member)) throw new AccessError("INVALID", "Use só números, por exemplo 49,90.");
    const now = new Date();
    await setPrice(db, { actorId: user.id, productId, audience: "VISITOR", amountCents: visitor, now });
    await setPrice(db, { actorId: user.id, productId, audience: "MEMBER", amountCents: member, now });
  });
}

export async function criarTurma(form: FormData) {
  const { db, user } = await requireAdminUser();
  const cap = val(form, "vagas");
  await run("/admin/turmas", "Turma criada.", async () => {
    if (!val(form, "inicio") || !val(form, "fim")) throw new AccessError("INVALID", "Informe início e fim.");
    await createCohort(db, {
      actorId: user.id, productId: val(form, "productId"), name: val(form, "nome"),
      startsAt: startOfDayBR(val(form, "inicio")), endsAt: endOfDayBR(val(form, "fim")),
      capacity: cap ? Number(cap) : null,
    });
  });
}

export async function criarEncontros(form: FormData) {
  const { db, user } = await requireAdminUser();
  await run("/admin/agenda", "Encontro(s) criado(s) e lembretes agendados.", () =>
    createEvents(db, {
      actorId: user.id, productId: val(form, "productId"), title: val(form, "titulo"),
      startDate: val(form, "data"), time: val(form, "hora"), durationMin: Number(val(form, "duracao") || 60),
      weeks: Number(val(form, "semanas") || 1), weekdays: form.getAll("dias").map(Number),
      meetingUrl: val(form, "link"), hostName: val(form, "anfitriao"), userId: val(form, "userId") || undefined, cohortId: val(form, "turmaId") || undefined, now: new Date(),
    }));
}

export async function cancelarEncontro(form: FormData) {
  const { db, user } = await requireAdminUser();
  await run("/admin/agenda", "Encontro cancelado e pessoas avisadas.", () =>
    cancelEvent(db, { actorId: user.id, eventId: val(form, "id"), now: new Date() }));
}

export async function enviarAnotacao(form: FormData) {
  const { db, user } = await requireAdminUser();
  const due = val(form, "prazo");
  await run("/admin/pessoas", "Enviado.", () =>
    addNote(db, {
      actorId: user.id, clientId: val(form, "userId"), productId: val(form, "productId"),
      kind: val(form, "tipo") === "EXERCISE" ? "EXERCISE" : "NOTE",
      visibility: val(form, "visivel") === "nao" ? "STAFF_ONLY" : "CLIENT_VISIBLE",
      body: val(form, "texto"), dueAt: due ? endOfDayBR(due) : null,
    }));
}

export async function publicarMaterial(form: FormData) {
  const { db, user } = await requireAdminUser();
  const when = val(form, "data");
  const now = new Date();
  await run("/admin/materiais", "Material publicado.", () =>
    addContent(db, {
      actorId: user.id, productId: val(form, "productId"),
      kind: val(form, "tipo") as "DEVOTIONAL" | "BOOK_TIP" | "LESSON_LINK" | "ANNOUNCEMENT",
      title: val(form, "titulo"), body: val(form, "texto"), url: val(form, "link"),
      publishAt: when ? startOfDayBR(when) : now, now,
    }));
}

export async function removerMaterial(form: FormData) {
  const { db, user } = await requireAdminUser();
  await run("/admin/materiais", "Material removido.", () => removeContent(db, { actorId: user.id, contentId: val(form, "id") }));
}

function audienceFrom(form: FormData): Audience {
  const para = val(form, "para");
  if (para === "todos") return { kind: "ALL" };
  if (para.startsWith("produto:")) return { kind: "PRODUCT", productId: para.slice(8) };
  return { kind: "USER", userId: para.slice(7) };
}

export async function enviarAviso(form: FormData) {
  const { db, user } = await requireAdminUser();
  let count = 0;
  await run("/admin/avisos", "Aviso enviado.", async () => {
    const r = await sendAnnouncement(db, {
      actorId: user.id, audience: audienceFrom(form), title: val(form, "titulo"), body: val(form, "texto"),
      url: val(form, "link") || undefined, now: new Date(),
    });
    count = r.count;
  });
  void count;
}
