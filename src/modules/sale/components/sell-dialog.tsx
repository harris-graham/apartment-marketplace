"use client";

import { useRouter } from "next/navigation";

import { EntityFormDialog, type Field } from "@/shared/ui/entity-form-dialog";

import { sellApartment } from "../actions";
import { SALE_TYPE_LABELS, saleFormInput, type SaleFormInput } from "../schema";

const typeOptions = Object.entries(SALE_TYPE_LABELS).map(([value, label]) => ({ value, label }));

export function SellDialog({
  apartmentId,
  customers,
}: {
  apartmentId: number;
  customers: { value: number; label: string }[];
}) {
  const router = useRouter();
  const fields: Field<SaleFormInput>[] = [
    { name: "customerId", label: "Client", type: "select", options: customers },
    { name: "type", label: "Type de vente", type: "select", options: typeOptions },
  ];

  return (
    <EntityFormDialog<SaleFormInput>
      title="Vendre l'appartement"
      trigger="Vendre"
      schema={saleFormInput}
      fields={fields}
      defaultValues={{}}
      submit={(values) => sellApartment({ ...values, apartmentId })}
      onSuccess={(data) => {
        const id = (data as { id?: number } | undefined)?.id;
        router.push(id ? `/admin/sales/${id}/invoice` : "/admin/sales");
      }}
    />
  );
}
