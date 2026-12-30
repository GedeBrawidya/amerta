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
import { BRAND_LOGOS, BRAND_NAME, HERO_MEDIA } from "@/lib/brand";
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
  const title = `${brandName} — Jasa Undangan Pernikahan Digital & Adat Nusantara`;
  const description =
    settings.hero_subheadline ||
    "Jasa undangan pernikahan digital, undangan nikah online, dan undangan adat Nusantara (Jawa, Bali, modern). Siap dibagikan dalam 10 menit, mulai Rp69rb.";

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.byelve.com"
  ).replace(/\/+$/, "");

  return {
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: "/",
    },
    title: {
      default: title,
      template: `%s | ${brandName}`,
    },
    description,
    keywords: [
      "jasa undangan digital",
      "undangan digital",
      "undangan nikah",
      "undangan pernikahan digital",
      "undangan pernikahan online",
      "undangan adat",
      "undangan adat jawa",
      "undangan adat bali",
      "undangan adat nusantara",
      "wedding invitations",
      "digital wedding invitation",
      "website undangan pernikahan",
      "buku tamu digital",
      "qr check in pernikahan",
      "by elve",
      "byelve",
      brandName,
    ],
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "website",
      locale: "id_ID",
      siteName: brandName,
      title,
      description,
      images: [
        {
          url: HERO_MEDIA.coverImageUrl,
          width: 1200,
          height: 630,
          alt: `${brandName} Digital Wedding Invitation`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [HERO_MEDIA.coverImageUrl],
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { settings } = await getPublicSiteBundle();
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  const styleVars = {
    "--amerta-accent": "#A27A41",
  } as CSSProperties;

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.byelve.com"
  ).replace(/\/+$/, "");
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: BRAND_NAME,
      alternateName: ["By Elve", "byelve", "Elve Undangan Digital"],
      url: siteUrl,
      logo: `${siteUrl}/icon.png`,
      description:
        "Jasa pembuatan undangan pernikahan digital, undangan nikah online, dan undangan adat Nusantara.",
      sameAs: settings.instagram_url?.trim() ? [settings.instagram_url.trim()] : [],
      contactPoint: settings.whatsapp_number
        ? {
            "@type": "ContactPoint",
            telephone: `+${settings.whatsapp_number.replace(/\D/g, "")}`,
            contactType: "customer service",
            areaServed: "ID",
            availableLanguage: ["Indonesian", "English"],
          }
        : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: BRAND_NAME,
      alternateName: ["By Elve", "byelve"],
      url: siteUrl,
      inLanguage: "id-ID",
      description: settings.hero_subheadline || settings.tagline,
    },
  ];

  return (
    <html
      lang="id"
      className={`${bodoni.variable} ${cormorant.variable} ${jakarta.variable} ${poppins.variable} ${jetbrains.variable} ${greatVibes.variable} ${cinzel.variable} ${allura.variable} ${dmSans.variable} antialiased`}
      style={styleVars}
    >
      <body className="min-h-screen flex flex-col bg-paper text-midnight selection:bg-ice selection:text-midnight">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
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
