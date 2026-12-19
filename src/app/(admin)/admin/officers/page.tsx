import { redirect } from "next/navigation";

import { OfficerTable } from "@/modules/officer/components/officer-table";
import { officerService } from "@/modules/officer/service";
import { requireActor } from "@/shared/auth/guard";

export default async function OfficersPage() {
  const actor = await requireActor();
  if (actor.role !== "ADMIN") redirect("/admin");
  const officers = await officerService.list();
  return <OfficerTable officers={officers} currentId={actor.id} />;
}
