import type { MetadataRoute } from "next";
import { getPublicSiteBundle } from "@/lib/db/repository";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.byelve.com"
  ).replace(/\/+$/, "");

  const { products, referenceTime } = await getPublicSiteBundle();
  const lastMod = new Date(referenceTime);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: lastMod,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/catalog`,
      lastModified: lastMod,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/product`,
      lastModified: lastMod,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/demo/qr-checkin`,
      lastModified: lastMod,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${siteUrl}/demo/dashboard-tamu-pro`,
      lastModified: lastMod,
      changeFrequency: "monthly",
      priority: 0.75,
    },
  ];

  const demoRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${siteUrl}/demo/${product.slug}`,
    lastModified: new Date(product.updated_at || product.created_at),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...demoRoutes];
}
