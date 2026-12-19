import { asc, eq } from "drizzle-orm";

import { db } from "@/shared/db/client";

import { province, type ProvinceInput } from "./schema";

export const provinceRepository = {
  list: () => db.select().from(province).orderBy(asc(province.name)),

  async create(input: ProvinceInput) {
    const [row] = await db.insert(province).values(input).returning();
    return row;
  },

  async update(id: number, input: ProvinceInput) {
    const [row] = await db.update(province).set(input).where(eq(province.id, id)).returning();
    return row;
  },

  async remove(id: number) {
    const rows = await db.delete(province).where(eq(province.id, id)).returning({ id: province.id });
    return rows.length > 0;
  },
};
