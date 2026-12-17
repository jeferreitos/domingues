import { cache } from "react";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { supabaseServer } from "@/lib/supabase/server";
import { ensureAppUser } from "./appUser";

/** Usuário logado (nossa tabela `users`) ou redireciona para o login. */
/** `cache`: layout e página compartilham o mesmo resultado na mesma requisição (uma ida ao banco só). */
export const requireUser = cache(async () => {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) redirect("/entrar");
  const db = getDb();
  const user = await ensureAppUser(db, {
    id: data.user.id, email: data.user.email, emailVerified: !!data.user.email_confirmed_at,
    name: (data.user.user_metadata?.name as string | undefined) ?? null,
  });
  return { db, user };
});

/** Só administradores; os demais voltam para a vitrine. */
export async function requireAdminUser() {
  const s = await requireUser();
  if (s.user.role !== "ADMIN") redirect("/");
  return s;
}
