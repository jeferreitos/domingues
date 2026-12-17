import { exportUserData } from "@/server/privacy";
import { requireUser } from "@/server/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const { db, user } = await requireUser();
  const data = await exportUserData(db, user.id, new Date());
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="meus-dados.json"',
      "Cache-Control": "private, no-store",
    },
  });
}
