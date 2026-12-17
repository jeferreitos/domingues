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
  globalForDb.__sql ??= postgres(url, { prepare: false, max: 1 });
  return drizzle(globalForDb.__sql, { schema });
}
