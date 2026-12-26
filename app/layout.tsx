import { Analytics } from "@vercel/analytics/next";
import { BrandSettingsProvider } from "@/components/BrandSettingsContext";
import type { Metadata, Viewport } from "next";
import {
  Allura,
  Bodoni_Moda,
  Cinzel,
  Cormorant_Garamond,
  DM_Sans,
  Great_Vibes,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Poppins,
} from "next/font/google";
import Script from "next/script";
import type { CSSProperties } from "react";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { getGeneralWhatsAppUrl } from "@/lib/whatsapp";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cinzel-google",
  display: "swap",
});

const allura = Allura({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-allura-google",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans-google",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins-google",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-great-vibes",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#092119",
};

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteBundle();
  const brandName = BRAND_NAME;
  const title = `${brandName} — Jasa Undangan Pernikahan Digital`;
  const description = settings.hero_subheadline || settings.tagline;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${brandName}`,
    },
    description,
    keywords: [
      "undangan pernikahan digital",
      "wedding invitation digital",
      "undangan online",
      "undangan adat jawa",
      "undangan adat bali",
      brandName,
    ],
    icons: {
      icon: BRAND_LOGOS.darkSquare,
      shortcut: BRAND_LOGOS.darkSquare,
      apple: BRAND_LOGOS.darkSquare,
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: brandName,
      title,
      description,
      images: settings.hero_poster_url
        ? [
            {
              url: settings.hero_poster_url,
              width: 1200,
              height: 630,
              alt: `${brandName} Digital Wedding Invitation`,
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: settings.hero_poster_url ? [settings.hero_poster_url] : undefined,
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { settings } = await getPublicSiteBundle();
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  const styleVars = {
    "--amerta-accent": "#A27A41",
  } as CSSProperties;

  return (
    <html
      lang="id"
      className={`${bodoni.variable} ${cormorant.variable} ${jakarta.variable} ${poppins.variable} ${jetbrains.variable} ${greatVibes.variable} ${cinzel.variable} ${allura.variable} ${dmSans.variable} antialiased`}
      style={styleVars}
    >
      <body className="min-h-screen flex flex-col bg-paper text-midnight selection:bg-ice selection:text-midnight">
        <BrandSettingsProvider
          value={{
            brandName: BRAND_NAME,
            logoUrl: BRAND_LOGOS.lightTransparent,
            footerLogoUrl: BRAND_LOGOS.darkTransparent,
            faviconUrl: BRAND_LOGOS.darkSquare,
            instagramUrl: settings.instagram_url?.trim() || null,
            whatsappUrl: getGeneralWhatsAppUrl(settings),
          }}
        >
          {children}
        </BrandSettingsProvider>
        <Analytics />
        {gaId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="amerta-ga4" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
