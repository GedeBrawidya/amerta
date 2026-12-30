import type { Metadata } from "next";
import { Suspense } from "react";
import { FullCatalogSection } from "@/components/public/FullCatalogSection";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { PRODUCT_STYLES, type ProductStyle } from "@/lib/types";

export const metadata: Metadata = {
  title: "Katalog Template Undangan Pernikahan Digital & Adat",
  description:
    "Jelajahi koleksi template undangan digital, undangan nikah online, dan undangan adat Nusantara (Jawa, Bali, Botanical, Luxury & Clean) dari Elve.",
  alternates: {
    canonical: "/catalog",
  },
  openGraph: {
    title: "Katalog Template Undangan Pernikahan Digital & Adat | Elve",
    description:
      "Jelajahi koleksi template undangan digital, undangan nikah online, dan undangan adat Nusantara (Jawa, Bali, Botanical, Luxury & Clean) dari Elve.",
    url: "/catalog",
    type: "website",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
    title: "Katalog Template Undangan Pernikahan Digital & Adat | Elve",
    description:
      "Jelajahi koleksi template undangan digital, undangan nikah online, dan undangan adat Nusantara (Jawa, Bali, Botanical, Luxury & Clean) dari Elve.",
  },
};

function parseStyleParam(
  raw: string | string[] | undefined,
  validSet: Set<string>
): ProductStyle[] {
  if (!raw) return [];
  const joined = Array.isArray(raw) ? raw.join(",") : raw;
  return joined
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is ProductStyle => validSet.has(s));
}

async function CatalogContent({
  searchParams,
}: {
  searchParams: Promise<{ style?: string | string[]; tab?: string | string[] }>;
}) {
  const [params, { settings, products, catalogStyles, referenceTime }] =
    await Promise.all([searchParams, getPublicSiteBundle()]);
  const availableStyles =
    catalogStyles && catalogStyles.length > 0 ? catalogStyles : PRODUCT_STYLES;
  const validStyleSet = new Set<string>(availableStyles.map((s) => s.value));
  const initialStyles = parseStyleParam(params.style, validStyleSet);
  const rawTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const initialCategory =
    rawTab === "guestbook" ? "guestbook" : "invitations";

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.byelve.com"
  ).replace(/\/+$/, "");
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Beranda", item: `${siteUrl}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Katalog Undangan Digital",
        item: `${siteUrl}/catalog`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <FullCatalogSection
        key={`${initialCategory}-${initialStyles.join(",") || "all"}`}
        products={products}
        catalogStyles={availableStyles}
        settings={settings}
        referenceTime={referenceTime}
        initialStyles={initialStyles}
        initialCategory={initialCategory}
        isStandalonePage
      />
    </>
  );
}

export default function CatalogPage(props: PageProps<"/catalog">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-paper text-sm text-ink-muted">
          Memuat katalog...
        </div>
      }
    >
      <CatalogContent searchParams={props.searchParams} />
    </Suspense>
  );
}
