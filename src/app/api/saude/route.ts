import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db/client";

export const dynamic = "force-dynamic";

/** Diagnóstico: o app consegue falar com o banco? Não expõe segredos. */
export async function GET() {
  const t0 = Date.now();
  try {
    const r = await getDb().execute(sql`select count(*)::int as produtos from products`);
    return NextResponse.json({ ok: true, ms: Date.now() - t0, rows: (r as unknown as { produtos: number }[])[0] });
  } catch (e) {
    const top = e as Error & { code?: string; cause?: Error & { code?: string } };
    const err = top.cause ?? top;
    return NextResponse.json({ ok: false, ms: Date.now() - t0, code: err.code, erro: err.message.replace(/postgres(ql)?:\/\/\S+/g, "[url]") }, { status: 500 });
  }
}
