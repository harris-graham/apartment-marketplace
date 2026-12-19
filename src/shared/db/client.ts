import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/shared/env";
import * as schema from "./schema";

function createDb() {
  return drizzle(postgres(env().DATABASE_URL), { schema });
}

export type Database = ReturnType<typeof createDb>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as { db?: Database };

/** Created on first use (and reused across dev reloads), so `next build` needs no secrets. */
function getDb(): Database {
  return (globalForDb.db ??= createDb());
}

export const db: Database = new Proxy({} as Database, {
  get(_target, property) {
    const real = getDb();
    const value: unknown = Reflect.get(real, property);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
