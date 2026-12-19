import { db, type Transaction } from "./client";

/** Runs `fn` in a database transaction; services use this so they never import `db` directly. */
export function runInTransaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(fn);
}

export type { Transaction };
