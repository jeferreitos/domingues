"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { products } from "@/db/schema";
import { whatsappLink } from "@/config";
import { supabaseServer } from "@/lib/supabase/server";
import { ensureAppUser } from "@/server/appUser";
import { requestAccess } from "@/server/access";

/** "Quero conversar": registra o pedido (a equipe vê no painel) e leva a pessoa ao WhatsApp. */
export async function quererConversar(productId: string) {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/entrar");
  const db = getDb();
  const user = await ensureAppUser(db, {
    id: data.user.id, email: data.user.email, emailVerified: !!data.user.email_confirmed_at,
    name: (data.user.user_metadata?.name as string | undefined) ?? null,
  });
  const [p] = await db.select().from(products).where(eq(products.id, productId));
  if (!p) redirect("/");
  await requestAccess(db, { userId: user.id, productId: p.id });
  redirect(whatsappLink(`Olá! Sou ${user.name} e tenho interesse em: ${p.name}. Pode me explicar como funciona?`));
}
