import { and, asc, count, desc, eq, gte, inArray, lte } from "drizzle-orm";

import { db, type Transaction } from "@/shared/db/client";
import { office } from "@/modules/office/schema";
import { province } from "@/modules/province/schema";
import { site } from "@/modules/site/schema";

import { apartment, apartmentImage, type ApartmentFilter, type ApartmentInput } from "./schema";

function publicWhere(filter: ApartmentFilter) {
  return and(
    eq(apartment.status, "AVAILABLE"),
    filter.provinceId ? eq(office.provinceId, filter.provinceId) : undefined,
    filter.siteId ? eq(apartment.siteId, filter.siteId) : undefined,
    filter.minPrice !== undefined ? gte(apartment.priceMga, filter.minPrice) : undefined,
    filter.maxPrice !== undefined ? lte(apartment.priceMga, filter.maxPrice) : undefined,
  );
}

export const apartmentRepository = {
  /** Public catalogue: AVAILABLE apartments only. */
  async browse(filter: ApartmentFilter, limit: number, offset: number) {
    const where = publicWhere(filter);
    const base = db
      .select({
        id: apartment.id,
        address: apartment.address,
        priceMga: apartment.priceMga,
        siteLocation: site.location,
        areaM2: site.areaM2,
        provinceName: province.name,
      })
      .from(apartment)
      .innerJoin(site, eq(apartment.siteId, site.id))
      .innerJoin(office, eq(site.officeId, office.id))
      .innerJoin(province, eq(office.provinceId, province.id))
      .where(where);
    const [rows, [totalRow]] = await Promise.all([
      base.orderBy(desc(apartment.id)).limit(limit).offset(offset),
      db
        .select({ total: count() })
        .from(apartment)
        .innerJoin(site, eq(apartment.siteId, site.id))
        .innerJoin(office, eq(site.officeId, office.id))
        .where(where),
    ]);
    return { rows, total: totalRow?.total ?? 0 };
  },

  async findAvailable(id: number) {
    const [row] = await db
      .select({
        id: apartment.id,
        address: apartment.address,
        priceMga: apartment.priceMga,
        siteLocation: site.location,
        areaM2: site.areaM2,
        provinceName: province.name,
      })
      .from(apartment)
      .innerJoin(site, eq(apartment.siteId, site.id))
      .innerJoin(office, eq(site.officeId, office.id))
      .innerJoin(province, eq(office.provinceId, province.id))
      .where(and(eq(apartment.id, id), eq(apartment.status, "AVAILABLE")));
    return row;
  },

  sitemapEntries: () =>
    db
      .select({ id: apartment.id, updatedAt: apartment.updatedAt })
      .from(apartment)
      .where(eq(apartment.status, "AVAILABLE"))
      .orderBy(desc(apartment.id)),

  list: () =>
    db
      .select({
        id: apartment.id,
        address: apartment.address,
        priceMga: apartment.priceMga,
        status: apartment.status,
        siteId: apartment.siteId,
        siteLocation: site.location,
      })
      .from(apartment)
      .innerJoin(site, eq(apartment.siteId, site.id))
      .orderBy(desc(apartment.id)),

  listImages: (apartmentIds: number[]) =>
    apartmentIds.length === 0
      ? Promise.resolve([])
      : db
          .select({ id: apartmentImage.id, apartmentId: apartmentImage.apartmentId, key: apartmentImage.key })
          .from(apartmentImage)
          .where(inArray(apartmentImage.apartmentId, apartmentIds))
          .orderBy(asc(apartmentImage.position), asc(apartmentImage.id)),

  async findStatus(id: number) {
    const [row] = await db.select({ status: apartment.status }).from(apartment).where(eq(apartment.id, id));
    return row?.status;
  },

  async create(input: ApartmentInput) {
    const [row] = await db.insert(apartment).values(input).returning();
    return row;
  },

  /** Only touches AVAILABLE apartments, so a concurrent sale cannot be overwritten. */
  async update(id: number, input: ApartmentInput) {
    const [row] = await db
      .update(apartment)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(apartment.id, id), eq(apartment.status, "AVAILABLE")))
      .returning();
    return row;
  },

  /**
   * Atomically flips AVAILABLE -> SOLD and returns the price, or undefined if the apartment
   * is missing or already sold. The conditional UPDATE locks the row, so two concurrent
   * sales cannot both succeed.
   */
  async markSold(tx: Transaction, id: number) {
    const [row] = await tx
      .update(apartment)
      .set({ status: "SOLD", updatedAt: new Date() })
      .where(and(eq(apartment.id, id), eq(apartment.status, "AVAILABLE")))
      .returning({ priceMga: apartment.priceMga });
    return row?.priceMga;
  },

  async imageKeys(apartmentId: number) {
    const rows = await db
      .select({ key: apartmentImage.key })
      .from(apartmentImage)
      .where(eq(apartmentImage.apartmentId, apartmentId));
    return rows.map((row) => row.key);
  },

  /** Images are removed by the ON DELETE CASCADE foreign key. */
  async remove(id: number) {
    const rows = await db
      .delete(apartment)
      .where(and(eq(apartment.id, id), eq(apartment.status, "AVAILABLE")))
      .returning({ id: apartment.id });
    return rows.length > 0;
  },

  async countImages(apartmentId: number) {
    const [row] = await db
      .select({ total: count() })
      .from(apartmentImage)
      .where(eq(apartmentImage.apartmentId, apartmentId));
    return row?.total ?? 0;
  },

  async addImage(apartmentId: number, key: string, position: number) {
    const [row] = await db.insert(apartmentImage).values({ apartmentId, key, position }).returning();
    return row;
  },

  /** Returns the removed object key, or undefined when the image does not exist. */
  async removeImage(imageId: number) {
    const [row] = await db
      .delete(apartmentImage)
      .where(eq(apartmentImage.id, imageId))
      .returning({ key: apartmentImage.key });
    return row?.key;
  },
};
