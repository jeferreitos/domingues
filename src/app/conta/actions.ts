"use server";

import { redirect } from "next/navigation";
import { requestDeletion } from "@/server/privacy";
import { requireUser } from "@/server/session";

export async function pedirExclusao() {
  const { db, user } = await requireUser();
  await requestDeletion(db, user.id, new Date());
  redirect("/conta?ok=" + encodeURIComponent("Pedido enviado. A equipe vai falar com você para concluir."));
}
