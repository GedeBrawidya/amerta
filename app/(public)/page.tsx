import { CatalogShowcaseSection } from "@/components/public/CatalogShowcaseSection";
import { FaqSection } from "@/components/public/FaqSection";
import { HeroSection } from "@/components/public/HeroSection";
import { KeunggulanSection } from "@/components/public/KeunggulanSection";
import { PackageAddonsSection } from "@/components/public/PackageAddonsSection";
import { ReviewSliderSection } from "@/components/public/ReviewSliderSection";
import { getPublicSiteBundle } from "@/lib/db/repository";

export default async function HomePage() {
  const { settings, featured, reviews, faqs, referenceTime } =
    await getPublicSiteBundle();

  return (
    <>
      <HeroSection settings={settings} />
      <KeunggulanSection settings={settings} />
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
