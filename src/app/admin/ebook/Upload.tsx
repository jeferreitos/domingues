"use client";

import { createClient } from "@supabase/supabase-js";
import { useState } from "react";
import { prepararEnvio, registrarArquivo } from "./actions";

export function Upload({ productId }: { productId: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function enviar(f: FormData) {
    const file = f.get("arquivo") as File | null;
    const title = String(f.get("titulo") ?? "").trim();
    if (!file || !file.size) return setMsg("Escolha o arquivo PDF.");
    if (file.type !== "application/pdf") return setMsg("O arquivo precisa ser PDF.");
    setBusy(true); setMsg("Enviando…");
    const prep = await prepararEnvio();
    if ("erro" in prep) { setBusy(false); return setMsg(prep.erro ?? "Erro"); }
    const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const up = await sb.storage.from("ebooks").uploadToSignedUrl(prep.path, prep.token, file, { contentType: "application/pdf" });
    if (up.error) { setBusy(false); return setMsg("Falha no envio. Tente de novo."); }
    const r = await registrarArquivo(productId, title || file.name.replace(/\.pdf$/i, ""), prep.path);
    setBusy(false);
    setMsg("erro" in r && r.erro ? r.erro : "Pronto! O arquivo já está disponível para quem tem o e-book.");
  }

  return (
    <form action={enviar} className="form">
      <label>Nome que aparece para o cliente<input name="titulo" placeholder="ex.: Nome do e-book" /></label>
      <label>Arquivo PDF<input name="arquivo" type="file" accept="application/pdf" required /></label>
      <button className="btn" disabled={busy}>Enviar PDF</button>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}
