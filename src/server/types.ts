import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "@/db/schema";

/** Qualquer driver Drizzle/Postgres (postgres-js em produção, pglite nos testes). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
