"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { LEGAL_VERSION } from "@/lib/legal";
import { supabaseServer } from "@/lib/supabase/server";

const appUrl = async () => process.env.APP_URL ?? `https://${(await headers()).get("host")}`;
function back(path: string, params: Record<string, string>): never {
  redirect(`${path}?${new URLSearchParams(params)}`);
}
const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function entrar(form: FormData) {
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email: val(form, "email"), password: val(form, "senha") });
  if (error) {
    const naoConfirmado = error.code === "email_not_confirmed";
    back("/entrar", {
      erro: naoConfirmado
        ? "Seu e-mail ainda não foi confirmado. Confirme pelo e-mail que enviamos ou fale com a equipe."
        : "E-mail ou senha incorretos.",
    });
  }
  redirect("/");
}

export async function criarConta(form: FormData) {
  const senha = val(form, "senha");
  if (val(form, "aceite") !== "on") back("/entrar", { aba: "criar", erro: "Para criar a conta, aceite os termos e a política de privacidade." });
  if (senha.length < 8) back("/entrar", { aba: "criar", erro: "A senha precisa ter pelo menos 8 caracteres." });
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signUp({
    email: val(form, "email"), password: senha,
    options: { data: { name: val(form, "nome"), consent_at: new Date().toISOString(), legal_version: LEGAL_VERSION }, emailRedirectTo: `${await appUrl()}/auth/callback` },
  });
  if (error) back("/entrar", { aba: "criar", erro: "Não foi possível criar a conta. Tente outro e-mail ou entre." });
  back("/entrar", { ok: "Enviamos um e-mail para confirmar sua conta. Confirme e depois entre." });
}

export async function entrarComGoogle() {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google", options: { redirectTo: `${await appUrl()}/auth/callback` },
  });
  if (error || !data.url) back("/entrar", { erro: "Não foi possível entrar com o Google." });
  redirect(data.url);
}

export async function recuperarSenha(form: FormData) {
  const supabase = await supabaseServer();
  await supabase.auth.resetPasswordForEmail(val(form, "email"), {
    redirectTo: `${await appUrl()}/auth/callback?next=/redefinir`,
  });
  // Resposta igual exista ou não a conta (não revela quem é cadastrado).
  back("/recuperar", { ok: "Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha." });
}

export async function redefinirSenha(form: FormData) {
  const senha = val(form, "senha");
  if (senha.length < 8) back("/redefinir", { erro: "A senha precisa ter pelo menos 8 caracteres." });
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) back("/redefinir", { erro: "O link expirou. Peça um novo." });
  redirect("/");
}

export async function sair() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/entrar");
}
