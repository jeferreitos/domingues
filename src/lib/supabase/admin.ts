import { createClient } from "@supabase/supabase-js";

/** Cliente com chave de servidor (ignora RLS). SÓ no servidor, nunca enviar ao navegador. */
export function supabaseService() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY não configurada");
  return createClient(url, key, { auth: { persistSession: false } });
}
