import { and, asc, count, desc, eq, inArray } from "drizzle-orm";

import { db, type Transaction } from "@/shared/db/client";
import { site } from "@/modules/site/schema";

import { apartment, apartmentImage, type ApartmentInput } from "./schema";

export const apartmentRepository = {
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
