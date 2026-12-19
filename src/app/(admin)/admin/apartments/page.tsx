import { ApartmentTable } from "@/modules/apartment/components/apartment-table";
import { apartmentService } from "@/modules/apartment/service";
import { customerService } from "@/modules/customer/service";
import { SellDialog } from "@/modules/sale/components/sell-dialog";
import { siteService } from "@/modules/site/service";
import { requireActor } from "@/shared/auth/guard";

export default async function ApartmentsPage() {
  const actor = await requireActor();
  const [apartments, sites, customers] = await Promise.all([
    apartmentService.list(),
    siteService.list(),
    customerService.list(),
  ]);
  const customerOptions = customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` }));

  // This page is the composition root: it wires the sale module into the apartment table,
  // so the two modules never import each other's components.
  const rowActions = Object.fromEntries(
    apartments
      .filter((a) => a.status === "AVAILABLE")
      .map((a) => [a.id, <SellDialog key={a.id} apartmentId={a.id} customers={customerOptions} />]),
  );

  return (
    <ApartmentTable
      apartments={apartments}
      sites={sites.map((s) => ({ value: s.id, label: `${s.location} (${s.officeName})` }))}
      canDelete={actor.role === "ADMIN"}
      rowActions={rowActions}
    />
  );
}
