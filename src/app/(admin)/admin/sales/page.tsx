import { redirect } from "next/navigation";

import { SaleTable } from "@/modules/sale/components/sale-table";
import { saleService } from "@/modules/sale/service";
import { requireActor } from "@/shared/auth/guard";

export default async function SalesPage() {
  const actor = await requireActor();
  if (actor.role !== "ADMIN") redirect("/admin");
  return <SaleTable sales={await saleService.list()} />;
}
