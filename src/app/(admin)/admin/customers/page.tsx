import { CustomerTable } from "@/modules/customer/components/customer-table";
import { customerService } from "@/modules/customer/service";
import { requireActor } from "@/shared/auth/guard";

export default async function CustomersPage() {
  const actor = await requireActor();
  const customers = await customerService.list();
  return <CustomerTable customers={customers} canDelete={actor.role === "ADMIN"} />;
}
