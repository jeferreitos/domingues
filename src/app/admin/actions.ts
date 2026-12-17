"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AccessError, decideAccessRequest, grantEntitlementManual, revokeEntitlement } from "@/server/access";
import { createCohort, setPrice } from "@/server/admin";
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
