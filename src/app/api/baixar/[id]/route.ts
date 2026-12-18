import { eq } from "drizzle-orm";
import { contentDownloads, contentItems } from "@/db/schema";
import { stampPdf } from "@/delivery/stamp";
import { watermarkText } from "@/delivery/watermark";
import { effectiveAccess } from "@/domain";
import { supabaseService } from "@/lib/supabase/admin";
import { loadShowcaseInput } from "@/server/showcase";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Baixa o arquivo só quem tem acesso AGORA ao produto (ou admin). Cada PDF sai com a marca do comprador. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db, user } = await requireUser();
  const [c] = await db.select().from(contentItems).where(eq(contentItems.id, id));
  if (!c || c.kind !== "FILE" || !c.storageKey) return new Response("Arquivo não encontrado", { status: 404 });

  const now = new Date();
  if (user.role !== "ADMIN") {
    const snap = await loadShowcaseInput(db, user.id, now);
    if (!effectiveAccess(snap.entitlements, snap.products, user.id, c.productId, now))
      return new Response("Sem acesso a este arquivo", { status: 403 });
  }

  const { data, error } = await supabaseService().storage.from("ebooks").download(c.storageKey);
  if (error || !data) return new Response("Não foi possível obter o arquivo", { status: 502 });
  let out: Uint8Array = new Uint8Array(await data.arrayBuffer());
  try { out = await stampPdf(out, watermarkText(user, now)); } catch { /* arquivo não é PDF válido: entrega original */ }

  await db.insert(contentDownloads).values({ userId: user.id, contentId: c.id, ip: _req.headers.get("x-forwarded-for")?.split(",")[0] ?? null });
  const name = `${c.title.replace(/[^\w\- ]+/g, "").trim() || "ebook"}.pdf`;
  // Em partes (streaming): a Vercel limita respostas comuns a 4,5 MB, e o e-book é maior que isso.
  const bytes = out;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const CHUNK = 256 * 1024;
      for (let i = 0; i < bytes.length; i += CHUNK) controller.enqueue(bytes.subarray(i, i + CHUNK));
      controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(bytes.length),
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
