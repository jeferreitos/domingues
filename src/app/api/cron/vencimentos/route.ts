import { getDb } from "@/db/client";
import { sendExpiryWarnings } from "@/server/announcements";

export const dynamic = "force-dynamic";

/** Roda 1x por dia (vercel.json). A Vercel envia `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Não autorizado", { status: 401 });
  const n = await sendExpiryWarnings(getDb(), new Date());
  return Response.json({ avisados: n });
}
