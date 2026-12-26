"use client";

import Image from "next/image";
import { createContext, useContext, type ReactNode } from "react";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";

export interface BrandSettingsContextValue {
  brandName: string;
  logoUrl: string | null;
  footerLogoUrl: string | null;
  faviconUrl: string | null;
  instagramUrl: string | null;
  whatsappUrl: string | null;
}

const DEFAULT_BRAND_CONTEXT: BrandSettingsContextValue = {
  brandName: BRAND_NAME,
  logoUrl: BRAND_LOGOS.lightTransparent,
  footerLogoUrl: BRAND_LOGOS.darkTransparent,
  faviconUrl: BRAND_LOGOS.darkSquare,
  instagramUrl: null,
  whatsappUrl: null,
};

const BrandSettingsContext = createContext<BrandSettingsContextValue>(
  DEFAULT_BRAND_CONTEXT
);

export function BrandSettingsProvider({
  value,
  children,
}: {
  value: BrandSettingsContextValue;
  children: ReactNode;
}) {
  return (
    <BrandSettingsContext.Provider value={value}>
      {children}
    </BrandSettingsContext.Provider>
  );
}

export function useBrandSettings(): BrandSettingsContextValue {
  return useContext(BrandSettingsContext);
}

export function BrandLogoFallback({
  variant = "dark",
  className = "h-auto w-36 object-contain sm:w-44",
}: {
  variant?: "dark" | "light";
  className?: string;
}) {
  const { brandName, logoUrl, footerLogoUrl } = useBrandSettings();
  const src =
    variant === "dark"
      ? footerLogoUrl || logoUrl
      : logoUrl || footerLogoUrl;

  if (!src) {
    return (
      <span
        className={`font-serif text-3xl font-medium tracking-wide ${
          variant === "dark" ? "text-white" : "text-midnight"
        }`}
      >
        {brandName}
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={brandName}
      width={180}
      height={71}
      priority
      unoptimized
      className={className}
    />
  );
}
