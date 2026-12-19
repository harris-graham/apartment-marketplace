"use client";

import { useRouter } from "next/navigation";

import { EntityFormDialog, type Field } from "@/shared/ui/entity-form-dialog";
import { EntityTable, type Column } from "@/shared/ui/entity-table";

import { createSite, deleteSite, updateSite } from "../actions";
import { siteInput, type SiteInput } from "../schema";

type Row = { id: number; location: string; areaM2: number; officeId: number; officeName: string };
type Option = { value: number; label: string };

const columns: Column<Row>[] = [
  { header: "Emplacement", cell: (row) => row.location },
  { header: "Surface (m²)", cell: (row) => row.areaM2 },
  { header: "Bureau", cell: (row) => row.officeName },
];

export function SiteTable({
  sites,
  offices,
  canDelete,
}: {
  sites: Row[];
  offices: Option[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const fields: Field<SiteInput>[] = [
    { name: "location", label: "Emplacement" },
    { name: "areaM2", label: "Surface (m²)", type: "number" },
    { name: "officeId", label: "Bureau", type: "select", options: offices },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Sites</h1>
        <EntityFormDialog<SiteInput>
          title="Nouveau site"
          trigger="Ajouter"
          schema={siteInput}
          fields={fields}
          defaultValues={{ location: "" }}
          submit={(values) => createSite(values)}
        />
      </div>
      <EntityTable
        data={sites}
        columns={columns}
        actions={(row) => (
          <div className="flex justify-end gap-3">
            <EntityFormDialog<SiteInput>
              title="Modifier le site"
              trigger="Modifier"
              schema={siteInput}
              fields={fields}
              defaultValues={{
                location: row.location,
                areaM2: row.areaM2,
                officeId: row.officeId,
              }}
              submit={(values) => updateSite({ ...values, id: row.id })}
            />
            {canDelete ? (
              <button
                className="text-sm text-red-600 hover:underline"
                onClick={async () => {
                  if (!confirm(`Supprimer ${row.location} ?`)) return;
                  const result = await deleteSite({ id: row.id });
                  if (!result.ok) alert(result.message ?? "Suppression impossible.");
                  router.refresh();
                }}
              >
                Supprimer
              </button>
            ) : null}
          </div>
        )}
      />
    </section>
  );
}
