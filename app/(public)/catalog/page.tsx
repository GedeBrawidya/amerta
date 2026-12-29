import type { Metadata } from "next";
import { Suspense } from "react";
import { FullCatalogSection } from "@/components/public/FullCatalogSection";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { PRODUCT_STYLES, type ProductStyle } from "@/lib/types";

export const metadata: Metadata = {
  title: "Katalog Desain Undangan Digital",
  description:
    "Jelajahi seluruh koleksi desain undangan pernikahan digital Elve: Luxury, Clean, Adat Jawa, Adat Bali, dan Custom.",
  alternates: {
    canonical: "/catalog",
  },
  openGraph: {
    title: "Katalog Desain Undangan Digital | Elve",
    description:
      "Jelajahi seluruh koleksi desain undangan pernikahan digital Elve: Luxury, Clean, Adat Jawa, Adat Bali, dan Custom.",
    url: "/catalog",
    type: "website",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
    title: "Katalog Desain Undangan Digital | Elve",
    description:
      "Jelajahi seluruh koleksi desain undangan pernikahan digital Elve: Luxury, Clean, Adat Jawa, Adat Bali, dan Custom.",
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

  return (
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
