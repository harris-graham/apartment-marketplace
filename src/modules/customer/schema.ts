import { pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod";
import { id, timestamps } from "@/shared/db/columns";

export const customer = pgTable("customer", {
  id: id(),
  name: text().notNull(),
  phone: text().notNull(),
  address: text(),
  ...timestamps,
});

export const customerInput = z.object({
  name: z.string().trim().min(1).max(60),
  phone: z.string().trim().regex(/^\d{10}$/, "10 chiffres"),
  address: z.string().trim().max(60).optional().or(z.literal("")),
});
export type CustomerInput = z.infer<typeof customerInput>;
