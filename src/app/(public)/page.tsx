import type { Metadata } from "next";

import { ListingCard } from "@/modules/apartment/components/listing-card";
import { ListingFilters } from "@/modules/apartment/components/listing-filters";
import { Pagination } from "@/modules/apartment/components/pagination";
import { parseApartmentFilter } from "@/modules/apartment/schema";
import { apartmentService } from "@/modules/apartment/service";
import { provinceService } from "@/modules/province/service";
import { siteService } from "@/modules/site/service";

export const metadata: Metadata = {
  title: "Appartements à vendre",
  alternates: { canonical: "/" },
};

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const filter = parseApartmentFilter(await searchParams);
  const [catalogue, provinces, sites] = await Promise.all([
    apartmentService.browse(filter),
    provinceService.list(),
    siteService.list(),
  ]);

  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Appartements à vendre</h1>
      <ListingFilters
        filter={filter}
        provinces={provinces.map((p) => ({ value: p.id, label: p.name }))}
        sites={sites.map((s) => ({ value: s.id, label: s.location }))}
      />
      <p className="text-sm text-zinc-600">
        {catalogue.total === 0 ? "Aucun appartement" : `${catalogue.total} appartement(s) disponible(s)`}
      </p>
      {catalogue.items.length > 0 ? (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {catalogue.items.map((item) => (
            <li key={item.id} className="contents">
              <ListingCard item={item} />
            </li>
          ))}
        </ul>
      ) : null}
      <Pagination filter={filter} page={catalogue.page} pageCount={catalogue.pageCount} />
    </main>
  );
}
