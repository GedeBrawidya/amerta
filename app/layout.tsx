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
import { getPublicSiteBundle } from "@/lib/db/repository";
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
  const brandName = settings.brand_name?.trim() || "Elve";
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
    icons: settings.favicon_url
      ? {
          icon: settings.favicon_url,
          shortcut: settings.favicon_url,
        }
      : undefined,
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

  const rawAccent = settings.accent_color?.trim();
  const isLegacyBlue =
    !rawAccent ||
    rawAccent.toLowerCase() === "#3282b8" ||
    rawAccent.toLowerCase() === "#0f4c75";

  const styleVars = {
    "--amerta-accent": isLegacyBlue ? "#A27A41" : rawAccent,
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
            brandName: settings.brand_name?.trim() || "Elve",
            logoUrl: settings.logo_url?.trim() || null,
            footerLogoUrl: settings.footer_logo_url?.trim() || null,
            faviconUrl: settings.favicon_url?.trim() || null,
            instagramUrl: settings.instagram_url?.trim() || null,
            whatsappUrl: settings.whatsapp_number?.trim()
              ? `https://wa.me/${settings.whatsapp_number.replace(/\D/g, "")}`
              : null,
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
