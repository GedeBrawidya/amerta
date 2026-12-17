import type { Metadata } from "next";
import { ProductShowcasePage } from "@/components/public/ProductShowcasePage";
import { getPortfolioItems, getPublicSiteBundle } from "@/lib/db/repository";

export const metadata: Metadata = {
  title: "Produk — Wedding Invitation, GuestBook Dashboard & Website",
  description:
    "Jelajahi 3 produk utama Amerta: Wedding Invitation, GuestBook Dashboard, dan Website lengkap dengan portofolio dan daftar harga.",
};

export default async function ProductPage() {
  const [{ settings, products, referenceTime }, portfolios] =
    await Promise.all([getPublicSiteBundle(), getPortfolioItems()]);

  return (
    <ProductShowcasePage
      settings={settings}
      products={products}
      portfolios={portfolios}
      referenceTime={referenceTime}
    />
  );
}
