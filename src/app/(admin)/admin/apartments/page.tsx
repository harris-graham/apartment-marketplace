import { ApartmentTable } from "@/modules/apartment/components/apartment-table";
import { apartmentService } from "@/modules/apartment/service";
import { siteService } from "@/modules/site/service";
import { requireActor } from "@/shared/auth/guard";

export default async function ApartmentsPage() {
  const actor = await requireActor();
  const [apartments, sites] = await Promise.all([apartmentService.list(), siteService.list()]);
  return (
    <ApartmentTable
      apartments={apartments}
      sites={sites.map((s) => ({ value: s.id, label: `${s.location} (${s.officeName})` }))}
      canDelete={actor.role === "ADMIN"}
    />
  );
}
