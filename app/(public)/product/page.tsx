import type { Metadata } from "next";
import { FullCatalogSection } from "@/components/public/FullCatalogSection";
import { getPublicSiteBundle } from "@/lib/db/repository";

export const metadata: Metadata = {
  title: "Katalog Desain Undangan Digital",
  description:
    "Jelajahi seluruh koleksi desain undangan pernikahan digital Amerta: Luxury, Clean, Adat Jawa, Adat Bali, dan Custom.",
};

export default async function ProductPage() {
  const { settings, products, referenceTime } = await getPublicSiteBundle();

  return (
    <FullCatalogSection
      products={products}
      settings={settings}
      referenceTime={referenceTime}
      isStandalonePage
    />
  );
}
