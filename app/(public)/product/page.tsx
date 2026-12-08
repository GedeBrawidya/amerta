import type { Metadata } from "next";
import { PackageAddonsSection } from "@/components/public/PackageAddonsSection";
import { getPublicSiteBundle } from "@/lib/db/repository";

export const metadata: Metadata = {
  title: "Produk, Paket & Add-Ons Undangan Digital",
  description:
    "Bandingkan paket undangan pernikahan digital Amerta beserta rincian fitur dan daftar layanan add-ons.",
};

export default async function ProductPage() {
  const { settings } = await getPublicSiteBundle();

  return <PackageAddonsSection settings={settings} isStandalonePage />;
}
