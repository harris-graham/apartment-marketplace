import { notFound } from "next/navigation";

import { Invoice } from "@/modules/sale/components/invoice";
import { saleService } from "@/modules/sale/service";
import { requireActor } from "@/shared/auth/guard";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireActor();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const sale = await saleService.invoice(id).catch(() => null);
  // Same 404 for a missing sale and for someone else's: agents cannot probe which sales exist.
  if (!sale || (actor.role !== "ADMIN" && sale.officerId !== actor.id)) notFound();

  return <Invoice sale={sale} />;
}
