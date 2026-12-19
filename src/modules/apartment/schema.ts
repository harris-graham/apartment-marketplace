import { index, integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod";
import { id, timestamps } from "@/shared/db/columns";
import { site } from "@/modules/site/schema";

export const apartmentStatusEnum = pgEnum("apartment_status", ["AVAILABLE", "SOLD"]);

export const STATUS_LABELS = { AVAILABLE: "Disponible", SOLD: "Vendu" } as const;

export const MAX_IMAGES_PER_APARTMENT = 10;

export const apartment = pgTable(
  "apartment",
  {
    id: id(),
    address: text().notNull(),
    /** Price in Ariary (MGA), stored as an integer. */
    priceMga: integer("price_mga").notNull(),
    status: apartmentStatusEnum().notNull().default("AVAILABLE"),
    siteId: integer("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "restrict" }),
    ...timestamps,
  },
  (t) => [index("apartment_site_idx").on(t.siteId), index("apartment_status_idx").on(t.status)],
);

export const apartmentImage = pgTable("apartment_image", {
  id: id(),
  apartmentId: integer("apartment_id")
    .notNull()
    .references(() => apartment.id, { onDelete: "cascade" }),
  /** Object-storage key, never a URL or inline data. */
  key: text().notNull(),
  position: integer().notNull().default(0),
  ...timestamps,
});

/** The status is NOT an input: only the sale module marks an apartment SOLD. */
export const apartmentInput = z.object({
  address: z.string().trim().min(1, "Adresse requise").max(100),
  priceMga: z.number("Prix requis").int("Entier requis").positive("Prix positif requis"),
  siteId: z.number("Site requis").int().positive("Site requis"),
});
export type ApartmentInput = z.infer<typeof apartmentInput>;

export const imageUploadInput = z.object({
  apartmentId: z.number().int().positive(),
  file: z.instanceof(File, { message: "Fichier requis" }),
});

export const apartmentFilter = z.object({
  provinceId: z.coerce.number().int().positive().optional(),
  siteId: z.coerce.number().int().positive().optional(),
  minPrice: z.coerce.number().int().nonnegative().optional(),
  maxPrice: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().positive().default(1),
});
export type ApartmentFilter = z.infer<typeof apartmentFilter>;
