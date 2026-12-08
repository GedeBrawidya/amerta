import type { Metadata } from "next";
import { Suspense } from "react";
import { FullCatalogSection } from "@/components/public/FullCatalogSection";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { PRODUCT_STYLES, type ProductStyle } from "@/lib/types";

export const metadata: Metadata = {
  title: "Katalog Desain Undangan Digital",
  description:
    "Jelajahi seluruh koleksi desain undangan pernikahan digital Amerta: Luxury, Clean, Adat Jawa, Adat Bali, dan Custom.",
};

const VALID_STYLE_SET = new Set<string>(PRODUCT_STYLES.map((s) => s.value));

function parseStyleParam(raw?: string | string[]): ProductStyle[] {
  if (!raw) return [];
  const joined = Array.isArray(raw) ? raw.join(",") : raw;
  return joined
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is ProductStyle => VALID_STYLE_SET.has(s));
}

async function CatalogContent({
  searchParams,
}: {
  searchParams: Promise<{ style?: string | string[] }>;
}) {
  const [params, { settings, products, referenceTime }] = await Promise.all([
    searchParams,
    getPublicSiteBundle(),
  ]);
  const initialStyles = parseStyleParam(params.style);

  return (
    <FullCatalogSection
      key={initialStyles.join(",") || "all"}
      products={products}
      settings={settings}
      referenceTime={referenceTime}
      initialStyles={initialStyles}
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
