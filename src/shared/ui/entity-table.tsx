import type { ReactNode } from "react";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
};

type Props<T extends { id: number | string }> = {
  data: T[];
  columns: Column<T>[];
  /** Row-level actions (edit/delete buttons...), rendered in a trailing column. */
  actions?: (row: T) => ReactNode;
  empty?: string;
};

/** Generic table shared by every back-office entity: features only provide column configs. */
export function EntityTable<T extends { id: number | string }>({
  data,
  columns,
  actions,
  empty = "Aucun élément.",
}: Props<T>) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-zinc-600">
          <tr>
            {columns.map((column) => (
              <th key={column.header} className="px-4 py-3 font-medium">
                {column.header}
              </th>
            ))}
            {actions ? <th className="px-4 py-3" /> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {data.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td key={column.header} className="px-4 py-3">
                  {column.cell(row)}
                </td>
              ))}
              {actions ? (
                <td className="px-4 py-3 text-right whitespace-nowrap">{actions(row)}</td>
              ) : null}
            </tr>
          ))}
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (actions ? 1 : 0)}
                className="px-4 py-8 text-center text-zinc-500"
              >
                {empty}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
