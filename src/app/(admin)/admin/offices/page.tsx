import { OfficeTable } from "@/modules/office/components/office-table";
import { officeService } from "@/modules/office/service";
import { provinceService } from "@/modules/province/service";
import { requireActor } from "@/shared/auth/guard";

export default async function OfficesPage() {
  const actor = await requireActor();
  const [offices, provinces] = await Promise.all([officeService.list(), provinceService.list()]);
  return (
    <OfficeTable
      offices={offices}
      provinces={provinces.map((p) => ({ value: p.id, label: p.name }))}
      canDelete={actor.role === "ADMIN"}
    />
  );
}
