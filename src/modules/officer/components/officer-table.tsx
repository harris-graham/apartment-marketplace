"use client";

import { useRouter } from "next/navigation";

import { EntityFormDialog, type Field } from "@/shared/ui/entity-form-dialog";
import { EntityTable, type Column } from "@/shared/ui/entity-table";

import { createOfficer, deleteOfficer, updateOfficer } from "../actions";
import {
  newOfficerInput,
  officerInput,
  ROLE_LABELS,
  ROLES,
  type NewOfficerInput,
  type OfficerInput,
  type Role,
} from "../schema";

type Row = { id: string; name: string; email: string; phone: string | null; address: string | null; role: Role };

const columns: Column<Row>[] = [
  { header: "Nom", cell: (row) => row.name },
  { header: "Email", cell: (row) => row.email },
  { header: "Téléphone", cell: (row) => row.phone ?? "—" },
  { header: "Rôle", cell: (row) => ROLE_LABELS[row.role] },
];

const roleOptions = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

// The create form is the edit form plus a password, so the shared fields are typed for either.
const sharedFields = [
  { name: "name", label: "Nom" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Téléphone", type: "tel" },
  { name: "address", label: "Adresse" },
  { name: "role", label: "Rôle", type: "select", options: roleOptions },
] as const;

const baseFields = sharedFields as unknown as Field<OfficerInput>[];
const createFields = [
  ...sharedFields,
  { name: "password", label: "Mot de passe", type: "password" },
] as unknown as Field<NewOfficerInput>[];

export function OfficerTable({ officers, currentId }: { officers: Row[]; currentId: string }) {
  const router = useRouter();

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Agents</h1>
        <EntityFormDialog<NewOfficerInput>
          title="Nouvel agent"
          trigger="Ajouter"
          schema={newOfficerInput}
          fields={createFields}
          defaultValues={{ name: "", email: "", phone: "", address: "", role: "AGENT", password: "" }}
          submit={(values) => createOfficer(values)}
        />
      </div>
      <EntityTable
        data={officers}
        columns={columns}
        actions={(row) => (
          <div className="flex justify-end gap-3">
            <EntityFormDialog<OfficerInput>
              title="Modifier l'agent"
              trigger="Modifier"
              schema={officerInput}
              fields={baseFields}
              defaultValues={{
                name: row.name,
                email: row.email,
                phone: row.phone ?? "",
                address: row.address ?? "",
                role: row.role,
              }}
              submit={(values) => updateOfficer({ ...values, id: row.id })}
            />
            {row.id !== currentId ? (
              <button
                className="text-sm text-red-600 hover:underline"
                onClick={async () => {
                  if (!confirm(`Supprimer ${row.name} ?`)) return;
                  const result = await deleteOfficer({ id: row.id });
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
