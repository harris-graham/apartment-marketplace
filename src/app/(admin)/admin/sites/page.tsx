import { officeService } from "@/modules/office/service";
import { SiteTable } from "@/modules/site/components/site-table";
import { siteService } from "@/modules/site/service";
import { requireActor } from "@/shared/auth/guard";

export default async function SitesPage() {
  const actor = await requireActor();
  const [sites, offices] = await Promise.all([siteService.list(), officeService.list()]);
  return (
    <SiteTable
      sites={sites}
      offices={offices.map((o) => ({ value: o.id, label: `${o.name} (${o.provinceName})` }))}
      canDelete={actor.role === "ADMIN"}
    />
  );
}
