import { integer, pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod";
import { id, timestamps } from "@/shared/db/columns";
import { province } from "@/modules/province/schema";

export const office = pgTable("office", {
  id: id(),
  name: text().notNull(),
  address: text().notNull(),
  provinceId: integer("province_id")
    .notNull()
    .references(() => province.id, { onDelete: "restrict" }),
  ...timestamps,
});

export const officeInput = z.object({
  name: z.string().trim().min(1, "Requis").max(60),
  address: z.string().trim().min(1, "Requis").max(100),
  provinceId: z.number("Choisissez une province").int().positive("Choisissez une province"),
});
export type OfficeInput = z.infer<typeof officeInput>;
