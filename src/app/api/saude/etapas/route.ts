import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { getDb } from "@/db/client";
import { ensureAppUser } from "@/server/appUser";
import { loadShowcaseInput } from "@/server/showcase";
import { listForUser } from "@/server/notifications";

export const dynamic = "force-dynamic";

const limite = <T,>(p: Promise<T>, ms = 8000) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`travou (> ${ms}ms)`)), ms))]);

/** Diagnóstico temporário: tempo de cada etapa da página inicial. */
export async function GET() {
  const out: Record<string, string> = {};
  const etapa = async <T,>(nome: string, fn: () => Promise<T>) => {
    const t = Date.now();
    try { const r = await limite(fn()); out[nome] = `ok ${Date.now() - t}ms`; return r; }
    catch (e) { const x = e as Error & { cause?: Error }; out[nome] = `ERRO ${Date.now() - t}ms: ${(x.cause ?? x).message.slice(0, 200)}`; throw e; }
  };
  try {
    const supabase = await supabaseServer();
    const { data } = await etapa("getUser", () => supabase.auth.getUser());
    if (!data.user?.email) { out.fim = "sem usuário"; return NextResponse.json(out); }
    const db = getDb(); const now = new Date();
    const user = await etapa("ensureAppUser", () => ensureAppUser(db, { id: data.user!.id, email: data.user!.email!, emailVerified: !!data.user!.email_confirmed_at }));
    const input = await etapa("loadShowcaseInput", () => loadShowcaseInput(db, user.id, now));
    await etapa("listForUser", () => listForUser(db, user.id, now));
    out.fim = `ok (${input.catalog.length} produtos)`;
  } catch { /* detalhes em out */ }
  return NextResponse.json(out);
}
