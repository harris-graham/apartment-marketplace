import { asc, eq } from "drizzle-orm";

import { db } from "@/shared/db/client";

import { account, officer, type Role } from "./schema";

/** Persisted shape: empty phone/address are stored as NULL. */
export type OfficerValues = {
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: Role;
};

const publicColumns = {
  id: officer.id,
  name: officer.name,
  email: officer.email,
  phone: officer.phone,
  address: officer.address,
  role: officer.role,
};

export const officerRepository = {
  list: () => db.select(publicColumns).from(officer).orderBy(asc(officer.name)),

  /** Creates the officer and its credential account atomically. */
  create: (id: string, values: OfficerValues, passwordHash: string) =>
    db.transaction(async (tx) => {
      const [row] = await tx.insert(officer).values({ id, ...values, emailVerified: true }).returning(publicColumns);
      await tx.insert(account).values({
        id: crypto.randomUUID(),
        accountId: id,
        providerId: "credential",
        userId: id,
        password: passwordHash,
      });
      return row;
    }),

  async update(id: string, values: OfficerValues) {
    const [row] = await db
      .update(officer)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(officer.id, id))
      .returning(publicColumns);
    return row;
  },

  async remove(id: string) {
    const rows = await db.delete(officer).where(eq(officer.id, id)).returning({ id: officer.id });
    return rows.length > 0;
  },
};
