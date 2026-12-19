import { integer, pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod";
import { id, timestamps } from "@/shared/db/columns";
import { office } from "@/modules/office/schema";

export const site = pgTable("site", {
  id: id(),
  location: text().notNull(),
  /** Surface area in square metres. */
  areaM2: integer("area_m2").notNull(),
  officeId: integer("office_id")
    .notNull()
    .references(() => office.id, { onDelete: "restrict" }),
  ...timestamps,
});

export const siteInput = z.object({
  location: z.string().trim().min(1, "Requis").max(100),
  areaM2: z.number("Nombre requis").int().positive("Doit être positif"),
  officeId: z.number("Choisissez un bureau").int().positive("Choisissez un bureau"),
});
export type SiteInput = z.infer<typeof siteInput>;
