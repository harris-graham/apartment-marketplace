"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { formatMga } from "@/shared/utils/money";
import { EntityFormDialog, type Field } from "@/shared/ui/entity-form-dialog";
import { EntityTable, type Column } from "@/shared/ui/entity-table";

import { createApartment, deleteApartment, updateApartment } from "../actions";
import { apartmentInput, STATUS_LABELS, type ApartmentInput } from "../schema";
import { ImageManager } from "./image-manager";

type Row = {
  id: number;
  address: string;
  priceMga: number;
  status: keyof typeof STATUS_LABELS;
  siteId: number;
  siteLocation: string;
  images: { id: number; url: string }[];
};
type Option = { value: number; label: string };

const columns: Column<Row>[] = [
  { header: "Adresse", cell: (row) => row.address },
  { header: "Prix", cell: (row) => formatMga(row.priceMga) },
  { header: "Statut", cell: (row) => STATUS_LABELS[row.status] },
  { header: "Site", cell: (row) => row.siteLocation },
];

export function ApartmentTable({
  apartments,
  sites,
  canDelete,
  rowActions = {},
}: {
  apartments: Row[];
  sites: Option[];
  canDelete: boolean;
  /** Extra per-apartment controls supplied by the page (e.g. the sell dialog). */
  rowActions?: Record<number, ReactNode>;
}) {
  const router = useRouter();
  const fields: Field<ApartmentInput>[] = [
    { name: "address", label: "Adresse" },
    { name: "priceMga", label: "Prix (Ar)", type: "number" },
    { name: "siteId", label: "Site", type: "select", options: sites },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Appartements</h1>
        <EntityFormDialog<ApartmentInput>
          title="Nouvel appartement"
          trigger="Ajouter"
          schema={apartmentInput}
          fields={fields}
          defaultValues={{ address: "" }}
          submit={(values) => createApartment(values)}
        />
      </div>
      <EntityTable
        data={apartments}
        columns={columns}
        actions={(row) => {
          const sold = row.status === "SOLD";
          return (
            <div className="flex items-center justify-end gap-3">
              {rowActions[row.id]}
              <ImageManager apartmentId={row.id} images={row.images} readOnly={sold} />
              {sold ? null : (
                <EntityFormDialog<ApartmentInput>
                  title="Modifier l'appartement"
                  trigger="Modifier"
                  schema={apartmentInput}
                  fields={fields}
                  defaultValues={{ address: row.address, priceMga: row.priceMga, siteId: row.siteId }}
                  submit={(values) => updateApartment({ ...values, id: row.id })}
                />
              )}
              {canDelete && !sold ? (
                <button
                  className="text-sm text-red-600 hover:underline"
                  onClick={async () => {
                    if (!confirm(`Supprimer ${row.address} ?`)) return;
                    const result = await deleteApartment({ id: row.id });
                    if (!result.ok) alert(result.message ?? "Suppression impossible.");
                    router.refresh();
                  }}
                >
                  Supprimer
                </button>
              ) : null}
            </div>
          );
        }}
      />
    </section>
  );
}
