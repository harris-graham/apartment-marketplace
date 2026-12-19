import type { MetadataRoute } from "next";

import { apartmentService } from "@/modules/apartment/service";
import { siteUrl } from "@/shared/env";

// Reads the database, which is not available at build time.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const apartments = await apartmentService.sitemapEntries();
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    ...apartments.map((apartment) => ({
      url: `${base}/apartments/${apartment.id}`,
      lastModified: apartment.updatedAt,
      changeFrequency: "weekly" as const,
    })),
  ];
}
