"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { PageTransitionLoader } from "./PageTransitionLoader";
import { SmoothScrollProvider } from "./SmoothScrollProvider";

export function PublicMotionRoot({
  children,
  logoUrl,
  brandName,
}: {
  children: ReactNode;
  logoUrl?: string | null;
  brandName?: string;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>
        <PageTransitionLoader logoUrl={logoUrl} brandName={brandName} />
        {children}
      </SmoothScrollProvider>
    </MotionConfig>
  );
}
