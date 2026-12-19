import { formatMga } from "@/shared/utils/money";

import { SALE_TYPE_LABELS } from "../schema";
import { PrintButton } from "./print-button";

type Props = {
  sale: {
    id: number;
    type: keyof typeof SALE_TYPE_LABELS;
    totalMga: number;
    createdAt: Date;
    officerName: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string | null;
    apartmentAddress: string;
    siteLocation: string;
  };
};

export function Invoice({ sale }: Props) {
  return (
    <article className="mx-auto max-w-2xl space-y-6 rounded-lg border border-zinc-200 bg-white p-8 print:border-0 print:p-0">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Facture n° {sale.id}</h1>
          <p className="text-sm text-zinc-500">APART SHOP</p>
        </div>
        <div className="text-right text-sm">
          <p>{sale.createdAt.toLocaleDateString("fr-FR")}</p>
          <p className="text-zinc-500">Agent : {sale.officerName}</p>
        </div>
      </header>

      <section className="text-sm">
        <h2 className="mb-1 font-medium">Client</h2>
        <p>{sale.customerName}</p>
        <p>{sale.customerPhone}</p>
        {sale.customerAddress ? <p>{sale.customerAddress}</p> : null}
      </section>

      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-300 text-zinc-600">
          <tr>
            <th className="py-2 font-medium">Désignation</th>
            <th className="py-2 font-medium">Type</th>
            <th className="py-2 text-right font-medium">Montant</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="py-3">
              {sale.apartmentAddress}
              <span className="block text-zinc-500">{sale.siteLocation}</span>
            </td>
            <td className="py-3">{SALE_TYPE_LABELS[sale.type]}</td>
            <td className="py-3 text-right">{formatMga(sale.totalMga)}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr className="border-t border-zinc-300 font-semibold">
            <td className="py-3" colSpan={2}>
              Total
            </td>
            <td className="py-3 text-right">{formatMga(sale.totalMga)}</td>
          </tr>
        </tfoot>
      </table>

      <PrintButton />
    </article>
  );
}
