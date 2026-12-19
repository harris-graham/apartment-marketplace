import { desc, eq } from "drizzle-orm";

import { apartment } from "@/modules/apartment/schema";
import { customer } from "@/modules/customer/schema";
import { officer } from "@/modules/officer/schema";
import { site } from "@/modules/site/schema";
import { db, type Transaction } from "@/shared/db/client";

import { sale, type SaleInput } from "./schema";

const columns = {
  id: sale.id,
  type: sale.type,
  totalMga: sale.totalMga,
  createdAt: sale.createdAt,
  officerId: sale.officerId,
  officerName: officer.name,
  customerName: customer.name,
  customerPhone: customer.phone,
  customerAddress: customer.address,
  apartmentAddress: apartment.address,
  siteLocation: site.location,
};

const joined = () =>
  db
    .select(columns)
    .from(sale)
    .innerJoin(apartment, eq(sale.apartmentId, apartment.id))
    .innerJoin(site, eq(apartment.siteId, site.id))
    .innerJoin(customer, eq(sale.customerId, customer.id))
    .innerJoin(officer, eq(sale.officerId, officer.id));

export const saleRepository = {
  list: () => joined().orderBy(desc(sale.createdAt), desc(sale.id)),

  async findById(id: number) {
    const [row] = await joined().where(eq(sale.id, id));
    return row;
  },

  async create(tx: Transaction, values: SaleInput & { officerId: string; totalMga: number }) {
    const [row] = await tx.insert(sale).values(values).returning();
    return row;
  },
};
