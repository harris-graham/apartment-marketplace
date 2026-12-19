import Image from "next/image";
import Link from "next/link";

import { formatMga } from "@/shared/utils/money";

export type ListingCardData = {
  id: number;
  address: string;
  priceMga: number;
  siteLocation: string;
  areaM2: number;
  provinceName: string;
  coverUrl: string | null;
};

export function ListingCard({ item }: { item: ListingCardData }) {
  return (
    <Link
      href={`/apartments/${item.id}`}
      className="group overflow-hidden rounded-lg border border-zinc-200 bg-white transition hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-zinc-100">
        {item.coverUrl ? (
          <Image
            src={item.coverUrl}
            alt={item.address}
            fill
            unoptimized
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-zinc-400">Pas de photo</div>
        )}
      </div>
      <div className="space-y-1 p-4">
        <p className="text-lg font-semibold">{formatMga(item.priceMga)}</p>
        <p className="truncate group-hover:underline">{item.address}</p>
        <p className="text-sm text-zinc-600">
          {item.siteLocation}, {item.provinceName} · {item.areaM2} m²
        </p>
      </div>
    </Link>
  );
}
