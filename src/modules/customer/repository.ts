import { asc, eq } from "drizzle-orm";

import { db } from "@/shared/db/client";

import { customer } from "./schema";

/** Persisted shape: an empty address is stored as NULL. */
type CustomerValues = { name: string; phone: string; address: string | null };

export const customerRepository = {
  list: () => db.select().from(customer).orderBy(asc(customer.name)),

  async create(values: CustomerValues) {
    const [row] = await db.insert(customer).values(values).returning();
    return row;
  },

  async update(id: number, values: CustomerValues) {
    const [row] = await db.update(customer).set(values).where(eq(customer.id, id)).returning();
    return row;
  },

  async remove(id: number) {
    const rows = await db.delete(customer).where(eq(customer.id, id)).returning({ id: customer.id });
    return rows.length > 0;
  },
};
