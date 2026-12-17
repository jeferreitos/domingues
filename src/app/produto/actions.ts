"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AccessError } from "@/server/access";
import { completeExercise } from "@/server/productView";
import { requireUser } from "@/server/session";

export async function responderExercicio(form: FormData) {
  const { db, user } = await requireUser();
  const slug = String(form.get("slug") ?? "");
  let qs: URLSearchParams;
  try {
    await completeExercise(db, {
      userId: user.id, noteId: String(form.get("noteId") ?? ""), response: String(form.get("resposta") ?? ""), now: new Date(),
    });
    qs = new URLSearchParams({ ok: "Resposta enviada. Obrigado!" });
  } catch (e) {
    qs = new URLSearchParams({ erro: e instanceof AccessError ? e.message : "Não foi possível enviar." });
  }
  revalidatePath(`/produto/${slug}`);
  redirect(`/produto/${slug}?${qs}`);
}
