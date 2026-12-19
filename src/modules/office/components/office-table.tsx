"use client";

import { useRouter } from "next/navigation";

import { EntityFormDialog, type Field } from "@/shared/ui/entity-form-dialog";
import { EntityTable, type Column } from "@/shared/ui/entity-table";

import { createOffice, deleteOffice, updateOffice } from "../actions";
import { officeInput, type OfficeInput } from "../schema";

type Row = { id: number; name: string; address: string; provinceId: number; provinceName: string };
type Option = { value: number; label: string };

const columns: Column<Row>[] = [
  { header: "Nom", cell: (row) => row.name },
  { header: "Adresse", cell: (row) => row.address },
  { header: "Province", cell: (row) => row.provinceName },
];

export function OfficeTable({
  offices,
  provinces,
  canDelete,
}: {
  offices: Row[];
  provinces: Option[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const fields: Field<OfficeInput>[] = [
    { name: "name", label: "Nom" },
    { name: "address", label: "Adresse" },
    { name: "provinceId", label: "Province", type: "select", options: provinces },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Bureaux</h1>
        <EntityFormDialog<OfficeInput>
          title="Nouveau bureau"
          trigger="Ajouter"
          schema={officeInput}
          fields={fields}
          defaultValues={{ name: "", address: "" }}
          submit={(values) => createOffice(values)}
        />
      </div>
      <EntityTable
        data={offices}
        columns={columns}
        actions={(row) => (
          <div className="flex justify-end gap-3">
            <EntityFormDialog<OfficeInput>
              title="Modifier le bureau"
              trigger="Modifier"
              schema={officeInput}
              fields={fields}
              defaultValues={{
                name: row.name,
                address: row.address,
                provinceId: row.provinceId,
              }}
              submit={(values) => updateOffice({ ...values, id: row.id })}
            />
            {canDelete ? (
              <button
                className="text-sm text-red-600 hover:underline"
                onClick={async () => {
                  if (!confirm(`Supprimer ${row.name} ?`)) return;
                  const result = await deleteOffice({ id: row.id });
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
