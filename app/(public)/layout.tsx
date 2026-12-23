import type { ReactNode } from "react";
import { FooterSection } from "@/components/public/FooterSection";
import { Navbar } from "@/components/public/Navbar";
import { PublicMotionRoot } from "@/components/public/PublicMotionRoot";
import { SiteVisitTracker } from "@/components/public/SiteVisitTracker";
import { getPublicSiteBundle } from "@/lib/db/repository";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { settings } = await getPublicSiteBundle();

  const transitionLogoUrl =
    settings.footer_logo_url?.trim() || settings.logo_url?.trim() || null;

  return (
    <PublicMotionRoot
      logoUrl={transitionLogoUrl}
      brandName={settings.brand_name?.trim() || "Elve"}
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
