import type { ReactNode } from "react";
import { FooterSection } from "@/components/public/FooterSection";
import { Navbar } from "@/components/public/Navbar";
import { PromoWelcomePopup } from "@/components/public/PromoWelcomePopup";
import { PublicMotionRoot } from "@/components/public/PublicMotionRoot";
import { SiteVisitTracker } from "@/components/public/SiteVisitTracker";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import { getPublicSiteBundle } from "@/lib/db/repository";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { settings, activePromoTeaser, catalogStyles } =
    await getPublicSiteBundle();

  return (
    <PublicMotionRoot
      logoUrl={BRAND_LOGOS.darkTransparent}
      brandName={BRAND_NAME}
    >
      <div className="flex min-h-screen flex-col overflow-x-clip">
        <SiteVisitTracker />
        <PromoWelcomePopup
          teaser={activePromoTeaser ?? null}
          instagramUrl={settings.instagram_url}
          catalogStyles={catalogStyles}
        />
        <Navbar settings={settings} />
        <main className="flex-1 overflow-x-clip">{children}</main>
        <FooterSection settings={settings} />
      </div>
    </PublicMotionRoot>
  );
}
