import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { Gallery } from "@/modules/apartment/components/gallery";
import { apartmentService } from "@/modules/apartment/service";
import { formatMga } from "@/shared/utils/money";

// Cached per request so generateMetadata and the page share one query.
const load = cache(async (params: Promise<{ id: string }>) => {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return apartmentService.detail(id);
});

export async function generateMetadata({ params }: PageProps<"/apartments/[id]">): Promise<Metadata> {
  const apartment = await load(params);
  if (!apartment) return { title: "Appartement introuvable", robots: { index: false } };
  const description = `${apartment.address}, ${apartment.siteLocation} (${apartment.provinceName}) · ${apartment.areaM2} m² · ${formatMga(apartment.priceMga)}`;
  const cover = apartment.imageUrls[0];
  return {
    title: apartment.address,
    description,
    alternates: { canonical: `/apartments/${apartment.id}` },
    openGraph: { title: apartment.address, description, images: cover ? [cover] : undefined },
  };
}

export default async function ApartmentPage({ params }: PageProps<"/apartments/[id]">) {
  const apartment = await load(params);
  if (!apartment) notFound();

  return (
    <main className="grid gap-8 lg:grid-cols-[3fr_2fr]">
      <Gallery urls={apartment.imageUrls} alt={apartment.address} />
      <section className="space-y-4">
        <h1 className="text-2xl font-semibold">{apartment.address}</h1>
        <p className="text-3xl font-bold">{formatMga(apartment.priceMga)}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-zinc-500">Site</dt>
          <dd>{apartment.siteLocation}</dd>
          <dt className="text-zinc-500">Province</dt>
          <dd>{apartment.provinceName}</dd>
          <dt className="text-zinc-500">Surface du site</dt>
          <dd>{apartment.areaM2} m²</dd>
        </dl>
        <p className="text-sm text-zinc-600">Pour visiter ce bien, contactez l&apos;un de nos agents.</p>
      </section>
    </main>
  );
}
