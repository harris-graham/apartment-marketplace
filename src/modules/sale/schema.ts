import { integer, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { z } from "zod";

import { apartment } from "@/modules/apartment/schema";
import { customer } from "@/modules/customer/schema";
import { officer } from "@/modules/officer/schema";
import { id, timestamps } from "@/shared/db/columns";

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

export const SALE_TYPE_LABELS: Record<(typeof saleTypeEnum.enumValues)[number], string> = {
  CASH: "Comptant",
  CREDIT: "Crédit",
};

/** The officer and the total are NOT inputs: the server derives them. */
export const saleInput = z.object({
  apartmentId: z.number("Appartement requis").int().positive(),
  customerId: z.number("Client requis").int().positive(),
  type: z.enum(saleTypeEnum.enumValues, "Type requis"),
});
export type SaleInput = z.infer<typeof saleInput>;

/** What the sell dialog collects: the apartment comes from the row. */
export const saleFormInput = saleInput.omit({ apartmentId: true });
export type SaleFormInput = z.infer<typeof saleFormInput>;
