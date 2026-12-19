import { integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
// text is used for the officer FK column below
import { z } from "zod";
import { id, timestamps } from "@/shared/db/columns";
import { apartment } from "@/modules/apartment/schema";
import { customer } from "@/modules/customer/schema";
import { officer } from "@/modules/officer/schema";

export const saleTypeEnum = pgEnum("sale_type", ["CASH", "CREDIT"]);

export const sale = pgTable("sale", {
  id: id(),
  /** UNIQUE: an apartment can only be sold once. */
  apartmentId: integer("apartment_id")
    .notNull()
    .unique()
    .references(() => apartment.id, { onDelete: "restrict" }),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customer.id, { onDelete: "restrict" }),
  officerId: text("officer_id")
    .notNull()
    .references(() => officer.id, { onDelete: "restrict" }),
  totalMga: integer("total_mga").notNull(),
  type: saleTypeEnum().notNull(),
  ...timestamps,
});

/** The officer and the total are NOT inputs: the server derives them. */
export const saleInput = z.object({
  apartmentId: z.coerce.number().int().positive(),
  customerId: z.coerce.number().int().positive(),
  type: z.enum(saleTypeEnum.enumValues),
});
export type SaleInput = z.infer<typeof saleInput>;
