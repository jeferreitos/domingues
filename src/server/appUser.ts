import { eq } from "drizzle-orm";
import { users } from "@/db/schema";
import type { Db } from "./types";

/**
 * Liga a conta do Supabase Auth ao nosso `users`. Idempotente.
 * Só vincula uma linha pré-existente (ex.: cliente importado) pelo e-mail se o e-mail estiver VERIFICADO,
 * para ninguém assumir a conta de outra pessoa cadastrando o e-mail dela.
 */
export async function ensureAppUser(
  db: Db,
  auth: { id: string; email: string; emailVerified: boolean; name?: string | null },
) {
  const email = auth.email.trim().toLowerCase();
  const [byAuth] = await db.select().from(users).where(eq(users.authUserId, auth.id));
  if (byAuth) return byAuth;

  if (auth.emailVerified) {
    const [byEmail] = await db.select().from(users).where(eq(users.email, email));
    if (byEmail && !byEmail.authUserId) {
      const [u] = await db.update(users).set({ authUserId: auth.id }).where(eq(users.id, byEmail.id)).returning();
      return u!;
    }
  }
  const [u] = await db.insert(users).values({
    authUserId: auth.id, email, name: auth.name?.trim() || email.split("@")[0]!,
  }).onConflictDoNothing().returning();
  if (u) return u;
  throw new Error("Já existe uma conta com este e-mail. Confirme o e-mail para entrar.");
}
