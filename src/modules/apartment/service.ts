import { ConflictError } from "@/shared/actions/safe-action";
import type { Transaction } from "@/shared/db/client";
import { PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION, pgErrorCode } from "@/shared/db/errors";
import { deleteObject, publicUrl, putImage } from "@/shared/storage/s3";

import { apartmentRepository } from "./repository";
import {
  MAX_IMAGES_PER_APARTMENT,
  PUBLIC_PAGE_SIZE,
  type ApartmentFilter,
  type ApartmentInput,
} from "./schema";

function translate(error: unknown): never {
  const code = pgErrorCode(error);
  if (code === PG_UNIQUE_VIOLATION) throw new ConflictError("Cet appartement existe déjà.");
  if (code === PG_FOREIGN_KEY_VIOLATION) {
    throw new ConflictError("Opération impossible : site inconnu ou ventes rattachées.");
  }
  throw error;
}

/** Throws unless the apartment exists and is still for sale. */
async function requireAvailable(id: number): Promise<void> {
  const status = await apartmentRepository.findStatus(id);
  if (!status) throw new ConflictError("Appartement introuvable.");
  if (status === "SOLD") throw new ConflictError("Appartement vendu : modification impossible.");
}

/** Object cleanup must never fail the user's request: the DB is the source of truth. */
async function discardObjects(keys: string[]): Promise<void> {
  const results = await Promise.allSettled(keys.map((key) => deleteObject(key)));
  for (const result of results) {
    if (result.status === "rejected") console.error("Failed to delete image object", result.reason);
  }
}

export const apartmentService = {
  async list() {
    const rows = await apartmentRepository.list();
    const images = await apartmentRepository.listImages(rows.map((row) => row.id));
    return rows.map((row) => ({
      ...row,
      images: images
        .filter((image) => image.apartmentId === row.id)
        .map((image) => ({ id: image.id, url: publicUrl(image.key) })),
    }));
  },

  /** Public catalogue page. A page past the end is clamped to the last one. */
  async browse(filter: ApartmentFilter) {
    let page = filter.page;
    let result = await apartmentRepository.browse(filter, PUBLIC_PAGE_SIZE, (page - 1) * PUBLIC_PAGE_SIZE);
    const pageCount = Math.max(1, Math.ceil(result.total / PUBLIC_PAGE_SIZE));
    if (page > pageCount) {
      page = pageCount;
      result = await apartmentRepository.browse(filter, PUBLIC_PAGE_SIZE, (page - 1) * PUBLIC_PAGE_SIZE);
    }
    const images = await apartmentRepository.listImages(result.rows.map((row) => row.id));
    const items = result.rows.map((row) => {
      const cover = images.find((image) => image.apartmentId === row.id);
      return { ...row, coverUrl: cover ? publicUrl(cover.key) : null };
    });
    return { items, total: result.total, page, pageCount };
  },

  /** Public detail: null unless the apartment exists and is still available. */
  async detail(id: number) {
    const row = await apartmentRepository.findAvailable(id);
    if (!row) return null;
    const images = await apartmentRepository.listImages([id]);
    return { ...row, imageUrls: images.map((image) => publicUrl(image.key)) };
  },

  sitemapEntries: () => apartmentRepository.sitemapEntries(),

  async create(input: ApartmentInput) {
    try {
      return await apartmentRepository.create(input);
    } catch (error) {
      return translate(error);
    }
  },

  async update(id: number, input: ApartmentInput) {
    try {
      await requireAvailable(id);
      const row = await apartmentRepository.update(id, input);
      if (!row) throw new ConflictError("Appartement vendu : modification impossible.");
      return row;
    } catch (error) {
      return translate(error);
    }
  },

  async remove(id: number) {
    try {
      await requireAvailable(id);
      const keys = await apartmentRepository.imageKeys(id);
      if (!(await apartmentRepository.remove(id))) {
        throw new ConflictError("Appartement vendu : suppression impossible.");
      }
      await discardObjects(keys);
    } catch (error) {
      translate(error);
    }
  },

  /** Called by the sale module inside its transaction. Returns the price to bill. */
  async markSold(tx: Transaction, id: number): Promise<number> {
    const price = await apartmentRepository.markSold(tx, id);
    if (price === undefined) throw new ConflictError("Appartement introuvable ou déjà vendu.");
    return price;
  },

  async addImage(apartmentId: number, file: File) {
    await requireAvailable(apartmentId);
    const count = await apartmentRepository.countImages(apartmentId);
    if (count >= MAX_IMAGES_PER_APARTMENT) {
      throw new ConflictError(`Maximum ${MAX_IMAGES_PER_APARTMENT} photos par appartement.`);
    }
    let key: string;
    try {
      key = await putImage(`apartments/${apartmentId}`, file);
    } catch (error) {
      if (error instanceof Error && /Unsupported|too large/.test(error.message)) {
        throw new ConflictError("Image invalide : JPEG, PNG ou WebP, 5 Mo maximum.");
      }
      throw error;
    }
    try {
      return await apartmentRepository.addImage(apartmentId, key, count);
    } catch (error) {
      await discardObjects([key]);
      return translate(error);
    }
  },

  async removeImage(imageId: number) {
    const key = await apartmentRepository.removeImage(imageId);
    if (!key) throw new ConflictError("Photo introuvable.");
    await discardObjects([key]);
  },
};
