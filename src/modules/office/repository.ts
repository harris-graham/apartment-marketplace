import { asc, eq } from "drizzle-orm";

import { db } from "@/shared/db/client";
import { province } from "@/modules/province/schema";

import { office, type OfficeInput } from "./schema";

export const officeRepository = {
  list: () =>
    db
      .select({
        id: office.id,
        name: office.name,
        address: office.address,
        provinceId: office.provinceId,
        provinceName: province.name,
      })
      .from(office)
      .innerJoin(province, eq(office.provinceId, province.id))
      .orderBy(asc(office.name)),

  async create(input: OfficeInput) {
    const [row] = await db.insert(office).values(input).returning();
    return row;
  },

  async update(id: number, input: OfficeInput) {
    const [row] = await db.update(office).set(input).where(eq(office.id, id)).returning();
    return row;
  },

  async remove(id: number) {
    const rows = await db.delete(office).where(eq(office.id, id)).returning({ id: office.id });
    return rows.length > 0;
  },
};
