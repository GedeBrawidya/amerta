"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { PageTransitionLoader } from "./PageTransitionLoader";
import { SmoothScrollProvider } from "./SmoothScrollProvider";

export function PublicMotionRoot({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>
        <PageTransitionLoader />
        {children}
      </SmoothScrollProvider>
    </MotionConfig>
  );
}
