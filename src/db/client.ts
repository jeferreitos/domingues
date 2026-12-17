import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Conexão com o Postgres do Supabase.
 * Na Vercel (serverless) use a URL do POOLER em modo transaction (porta 6543) em DATABASE_URL;
 * por isso `prepare: false`. Para migrações use DIRECT_URL (porta 5432).
 */
const globalForDb = globalThis as unknown as { __sql?: ReturnType<typeof postgres> };

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  const local = /localhost|127\.0\.0\.1/.test(url);
  globalForDb.__sql ??= postgres(url, {
    prepare: false,
    fetch_types: false, // a consulta de tipos ao conectar estoura o tempo no pooler do Supabase
    max: 5, // várias conexões: evita enfileirar consultas simultâneas (layout + página) na mesma conexão
    ssl: local ? false : "require", // Supabase exige TLS
    connect_timeout: 8, // falha rápido em vez de travar a página
    idle_timeout: 20,
  });
  return drizzle(globalForDb.__sql, { schema });
}
