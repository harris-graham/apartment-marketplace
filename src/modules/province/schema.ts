import { pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod";
import { id, timestamps } from "@/shared/db/columns";

export const province = pgTable("province", {
  id: id(),
  name: text().notNull().unique(),
  ...timestamps,
});

export const provinceInput = z.object({
  name: z.string().trim().min(1).max(60),
});
export type ProvinceInput = z.infer<typeof provinceInput>;
