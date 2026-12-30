import { connection } from "next/server";
import { Suspense } from "react";
import { AnimatedStatNumber } from "@/components/public/AnimatedStatNumber";
import { CatalogShowcaseSection } from "@/components/public/CatalogShowcaseSection";
import { FaqSection } from "@/components/public/FaqSection";
import { HeroSection } from "@/components/public/HeroSection";
import { KeunggulanSection } from "@/components/public/KeunggulanSection";
import { PackageAddonsSection } from "@/components/public/PackageAddonsSection";
import { ReviewSliderSection } from "@/components/public/ReviewSliderSection";
import {
  getClientSubmissions,
  getPublicSiteBundle,
  getRawDataBundle,
} from "@/lib/db/repository";

async function LiveStatsStrip({ fallbackTemplateCount }: { fallbackTemplateCount: number }) {
  await connection();
  const [submissions, liveBundle] = await Promise.all([
    getClientSubmissions(),
    getRawDataBundle().catch(() => null),
  ]);
  const templateCount = liveBundle
    ? liveBundle.products.filter((p) => p.status === "published").length
    : fallbackTemplateCount;
  const createdCount = submissions.length;
  const totalGuests = submissions.reduce(
    (sum, s) => sum + (s.guests?.length ?? 0),
    0
  );
  const totalOpens = submissions.reduce(
    (sum, s) => sum + (s.open_count ?? 0),
    0
  );
  const publishedLinks = submissions.filter((s) =>
    Boolean(s.published_url || s.client_slug)
  ).length;
  const publishedCount = totalGuests + totalOpens || publishedLinks;

  return (
    <section className="border-y border-hairline bg-paper py-8 sm:py-10">
      <div className="mx-auto grid max-w-5xl grid-cols-3 gap-4 px-4 text-center sm:gap-8 sm:px-6">
        <div>
          <p className="font-serif text-2xl font-semibold text-midnight sm:text-4xl">
            <AnimatedStatNumber value={templateCount} />
          </p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-ink-muted sm:text-xs">
            Template Tersedia
          </p>
        </div>
        <div className="border-x border-hairline px-2">
          <p className="font-serif text-2xl font-semibold text-midnight sm:text-4xl">
            <AnimatedStatNumber value={createdCount} />
          </p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-ink-muted sm:text-xs">
            Undangan Dibuat
          </p>
        </div>
        <div>
          <p className="font-serif text-2xl font-semibold text-midnight sm:text-4xl">
            <AnimatedStatNumber value={publishedCount} />
          </p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wider text-ink-muted sm:text-xs">
            Undangan Disebar
          </p>
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const { settings, products, featured, reviews, faqs, referenceTime } =
    await getPublicSiteBundle();

  const templateCount = products.filter((p) => p.status === "published").length;
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.byelve.com"
  ).replace(/\/+$/, "");

  const lowestPrice = products.reduce<number | null>((min, p) => {
    const val = typeof p.harga === "number" && p.harga > 0 ? p.harga : null;
    if (val === null) return min;
    return min === null ? val : Math.min(min, val);
  }, null);

  const highestPrice = products.reduce<number | null>((max, p) => {
    const val = typeof p.harga === "number" && p.harga > 0 ? p.harga : null;
    if (val === null) return max;
    return max === null ? val : Math.max(max, val);
  }, null);

  const homeJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "Jasa Undangan Pernikahan Digital & Adat Nusantara",
      serviceType: "Digital Wedding Invitation",
      provider: {
        "@type": "Organization",
        name: "Elve",
        url: siteUrl,
      },
      areaServed: {
        "@type": "Country",
        name: "Indonesia",
      },
      description:
        settings.hero_subheadline ||
        "Koleksi undangan pernikahan digital, undangan nikah online, dan undangan adat Nusantara.",
      ...(lowestPrice !== null
        ? {
            offers: {
              "@type": "AggregateOffer",
              priceCurrency: "IDR",
              lowPrice: lowestPrice,
              highPrice: highestPrice ?? lowestPrice,
              offerCount: templateCount,
              url: `${siteUrl}/catalog`,
            },
          }
        : {}),
    },
    ...(faqs.length > 0
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((faq) => ({
              "@type": "Question",
              name: faq.pertanyaan,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.jawaban,
              },
            })),
          },
        ]
      : []),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <HeroSection settings={settings} />
      <Suspense
        fallback={
          <section className="border-y border-hairline bg-paper py-8 sm:py-10">
            <div className="mx-auto h-16 max-w-5xl px-4" />
          </section>
        }
      >
        <LiveStatsStrip fallbackTemplateCount={templateCount} />
      </Suspense>
      <KeunggulanSection settings={settings} products={products} />
      <CatalogShowcaseSection
        items={featured.items}
        hasActivePromo={featured.hasActivePromo}
        settings={settings}
        referenceTime={referenceTime}
      />
      <PackageAddonsSection settings={settings} />
      <FaqSection faqs={faqs} settings={settings} />
      <ReviewSliderSection reviews={reviews} />
    </>
  );
}
