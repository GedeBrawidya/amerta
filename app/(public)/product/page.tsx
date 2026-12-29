import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductShowcasePage } from "@/components/public/ProductShowcasePage";
import { getPortfolioItems, getPublicSiteBundle } from "@/lib/db/repository";

export const metadata: Metadata = {
  title: "Produk — Wedding Invitation, GuestBook Dashboard & Website",
  description:
    "Jelajahi 3 produk utama Elve: Wedding Invitation, GuestBook Dashboard, dan Website lengkap dengan portofolio dan daftar harga.",
  alternates: {
    canonical: "/product",
  },
  openGraph: {
    title: "Produk — Wedding Invitation, GuestBook Dashboard & Website | Elve",
    description:
      "Jelajahi 3 produk utama Elve: Wedding Invitation, GuestBook Dashboard, dan Website lengkap dengan portofolio dan daftar harga.",
    url: "/product",
    type: "website",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
    title: "Produk — Wedding Invitation, GuestBook Dashboard & Website | Elve",
    description:
      "Jelajahi 3 produk utama Elve: Wedding Invitation, GuestBook Dashboard, dan Website lengkap dengan portofolio dan daftar harga.",
  },
};

async function ProductPageContent() {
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

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-muted">
          Memuat halaman produk...
        </div>
      }
    >
      <ProductPageContent />
    </Suspense>
  );
}
