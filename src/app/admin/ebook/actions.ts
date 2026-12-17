"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { supabaseService } from "@/lib/supabase/admin";
import { registerFile } from "@/server/adminContent";
import { requireAdminUser } from "@/server/session";

/** Gera um endereço de envio direto ao storage privado (o PDF não passa pelo servidor do app). */
export async function prepararEnvio() {
  await requireAdminUser();
  const path = `ebook/${randomUUID()}.pdf`;
  const { data, error } = await supabaseService().storage.from("ebooks").createSignedUploadUrl(path);
  if (error || !data) return { erro: "Não foi possível preparar o envio." } as const;
  return { path, token: data.token } as const;
}

export async function registrarArquivo(productId: string, title: string, storageKey: string) {
  const { db, user } = await requireAdminUser();
  try { await registerFile(db, { actorId: user.id, productId, title, storageKey }); }
  catch (e) { return { erro: e instanceof Error ? e.message : "Erro" }; }
  revalidatePath("/admin/ebook");
  return { ok: true };
}
