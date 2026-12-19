"use client";

import { useRouter } from "next/navigation";

import { EntityFormDialog } from "@/shared/ui/entity-form-dialog";
import { EntityTable, type Column } from "@/shared/ui/entity-table";

import { createProvince, deleteProvince, updateProvince } from "../actions";
import { provinceInput, type ProvinceInput } from "../schema";

type Row = { id: number; name: string };

const columns: Column<Row>[] = [{ header: "Nom", cell: (row) => row.name }];
const fields = [{ name: "name", label: "Nom" }] as const;

export function ProvinceTable({ provinces, canDelete }: { provinces: Row[]; canDelete: boolean }) {
  const router = useRouter();

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Provinces</h1>
        <EntityFormDialog<ProvinceInput>
          title="Nouvelle province"
          trigger="Ajouter"
          schema={provinceInput}
          fields={[...fields]}
          defaultValues={{ name: "" }}
          submit={(values) => createProvince(values)}
        />
      </div>
      <EntityTable
        data={provinces}
        columns={columns}
        actions={(row) => (
          <div className="flex justify-end gap-3">
            <EntityFormDialog<ProvinceInput>
              title="Modifier la province"
              trigger="Modifier"
              schema={provinceInput}
              fields={[...fields]}
              defaultValues={{ name: row.name }}
              submit={(values) => updateProvince({ ...values, id: row.id })}
            />
            {canDelete ? (
              <button
                className="text-sm text-red-600 hover:underline"
                onClick={async () => {
                  if (!confirm(`Supprimer ${row.name} ?`)) return;
                  const result = await deleteProvince({ id: row.id });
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
