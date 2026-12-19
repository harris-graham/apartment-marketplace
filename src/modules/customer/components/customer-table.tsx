"use client";

import { useRouter } from "next/navigation";

import { EntityFormDialog, type Field } from "@/shared/ui/entity-form-dialog";
import { EntityTable, type Column } from "@/shared/ui/entity-table";

import { createCustomer, deleteCustomer, updateCustomer } from "../actions";
import { customerInput, type CustomerInput } from "../schema";

type Row = { id: number; name: string; phone: string; address: string | null };

const columns: Column<Row>[] = [
  { header: "Nom", cell: (row) => row.name },
  { header: "Téléphone", cell: (row) => row.phone },
  { header: "Adresse", cell: (row) => row.address ?? "—" },
];

const fields: Field<CustomerInput>[] = [
  { name: "name", label: "Nom" },
  { name: "phone", label: "Téléphone", type: "tel" },
  { name: "address", label: "Adresse" },
];

export function CustomerTable({ customers, canDelete }: { customers: Row[]; canDelete: boolean }) {
  const router = useRouter();

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Clients</h1>
        <EntityFormDialog<CustomerInput>
          title="Nouveau client"
          trigger="Ajouter"
          schema={customerInput}
          fields={fields}
          defaultValues={{ name: "", phone: "", address: "" }}
          submit={(values) => createCustomer(values)}
        />
      </div>
      <EntityTable
        data={customers}
        columns={columns}
        actions={(row) => (
          <div className="flex justify-end gap-3">
            <EntityFormDialog<CustomerInput>
              title="Modifier le client"
              trigger="Modifier"
              schema={customerInput}
              fields={fields}
              defaultValues={{ name: row.name, phone: row.phone, address: row.address ?? "" }}
              submit={(values) => updateCustomer({ ...values, id: row.id })}
            />
            {canDelete ? (
              <button
                className="text-sm text-red-600 hover:underline"
                onClick={async () => {
                  if (!confirm(`Supprimer ${row.name} ?`)) return;
                  const result = await deleteCustomer({ id: row.id });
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
