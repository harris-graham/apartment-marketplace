import Link from "next/link";

import type { ApartmentFilter } from "../schema";

type Option = { value: number; label: string };

const field = "w-full rounded border border-zinc-300 bg-white px-3 py-2 text-sm";

/** Plain GET form: filters live in the URL and work without JavaScript. */
export function ListingFilters({
  filter,
  provinces,
  sites,
}: {
  filter: ApartmentFilter;
  provinces: Option[];
  sites: Option[];
}) {
  return (
    <form method="get" className="grid gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="text-sm">
        Province
        <select name="provinceId" defaultValue={filter.provinceId ?? ""} className={field}>
          <option value="">Toutes</option>
          {provinces.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Site
        <select name="siteId" defaultValue={filter.siteId ?? ""} className={field}>
          <option value="">Tous</option>
          {sites.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        Prix min (Ar)
        <input type="number" name="minPrice" min={0} defaultValue={filter.minPrice ?? ""} className={field} />
      </label>
      <label className="text-sm">
        Prix max (Ar)
        <input type="number" name="maxPrice" min={1} defaultValue={filter.maxPrice ?? ""} className={field} />
      </label>
      <div className="flex items-end gap-3">
        <button type="submit" className="rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
          Filtrer
        </button>
        <Link href="/" className="py-2 text-sm underline">
          Réinitialiser
        </Link>
      </div>
    </form>
  );
}
