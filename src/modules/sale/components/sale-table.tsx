import Link from "next/link";

import { EntityTable, type Column } from "@/shared/ui/entity-table";
import { formatMga } from "@/shared/utils/money";

import { SALE_TYPE_LABELS } from "../schema";

type Row = {
  id: number;
  type: keyof typeof SALE_TYPE_LABELS;
  totalMga: number;
  createdAt: Date;
  officerName: string;
  customerName: string;
  apartmentAddress: string;
  siteLocation: string;
};

const columns: Column<Row>[] = [
  { header: "Date", cell: (row) => row.createdAt.toLocaleDateString("fr-FR") },
  { header: "Appartement", cell: (row) => row.apartmentAddress },
  { header: "Site", cell: (row) => row.siteLocation },
  { header: "Client", cell: (row) => row.customerName },
  { header: "Agent", cell: (row) => row.officerName },
  { header: "Type", cell: (row) => SALE_TYPE_LABELS[row.type] },
  { header: "Total", cell: (row) => formatMga(row.totalMga) },
];

export function SaleTable({ sales }: { sales: Row[] }) {
  return (
    <section className="space-y-4">
      <h1 className="text-xl font-semibold">Ventes</h1>
      <EntityTable
        data={sales}
        columns={columns}
        actions={(row) => (
          <Link href={`/admin/sales/${row.id}/invoice`} className="text-sm hover:underline">
            Facture
          </Link>
        )}
      />
    </section>
  );
}
