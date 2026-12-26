import type { ReactNode } from "react";
import { FooterSection } from "@/components/public/FooterSection";
import { Navbar } from "@/components/public/Navbar";
import { PublicMotionRoot } from "@/components/public/PublicMotionRoot";
import { SiteVisitTracker } from "@/components/public/SiteVisitTracker";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import { getPublicSiteBundle } from "@/lib/db/repository";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { settings } = await getPublicSiteBundle();

  return (
    <PublicMotionRoot
      logoUrl={BRAND_LOGOS.darkTransparent}
      brandName={BRAND_NAME}
    >
      <div className="flex min-h-screen flex-col">
        <SiteVisitTracker />
        <Navbar settings={settings} />
        <main className="flex-1">{children}</main>
        <FooterSection settings={settings} />
      </div>
    </PublicMotionRoot>
  );
}
