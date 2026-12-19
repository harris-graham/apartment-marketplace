import { asc, eq } from "drizzle-orm";

import { db } from "@/shared/db/client";
import { office } from "@/modules/office/schema";

import { site, type SiteInput } from "./schema";

export const siteRepository = {
  list: () =>
    db
      .select({
        id: site.id,
        location: site.location,
        areaM2: site.areaM2,
        officeId: site.officeId,
        officeName: office.name,
      })
      .from(site)
      .innerJoin(office, eq(site.officeId, office.id))
      .orderBy(asc(site.location)),

  async create(input: SiteInput) {
    const [row] = await db.insert(site).values(input).returning();
    return row;
  },

  async update(id: number, input: SiteInput) {
    const [row] = await db.update(site).set(input).where(eq(site.id, id)).returning();
    return row;
  },

  async remove(id: number) {
    const rows = await db.delete(site).where(eq(site.id, id)).returning({ id: site.id });
    return rows.length > 0;
  },
};
