import Link from "next/link";

import type { ApartmentFilter } from "../schema";

function hrefFor(filter: ApartmentFilter, page: number): string {
  const params = new URLSearchParams();
  if (filter.provinceId) params.set("provinceId", String(filter.provinceId));
  if (filter.siteId) params.set("siteId", String(filter.siteId));
  if (filter.minPrice !== undefined) params.set("minPrice", String(filter.minPrice));
  if (filter.maxPrice !== undefined) params.set("maxPrice", String(filter.maxPrice));
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

export function Pagination({
  filter,
  page,
  pageCount,
}: {
  filter: ApartmentFilter;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;
  const link = "rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm hover:bg-zinc-50";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-3">
      {page > 1 ? (
        <Link href={hrefFor(filter, page - 1)} rel="prev" className={link}>
          Précédent
        </Link>
      ) : null}
      <span className="text-sm text-zinc-600">
        Page {page} sur {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={hrefFor(filter, page + 1)} rel="next" className={link}>
          Suivant
        </Link>
      ) : null}
    </nav>
  );
}
