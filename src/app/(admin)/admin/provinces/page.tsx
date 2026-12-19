import { ProvinceTable } from "@/modules/province/components/province-table";
import { provinceService } from "@/modules/province/service";
import { requireActor } from "@/shared/auth/guard";

export default async function ProvincesPage() {
  const actor = await requireActor();
  const provinces = await provinceService.list();
  return <ProvinceTable provinces={provinces} canDelete={actor.role === "ADMIN"} />;
}
