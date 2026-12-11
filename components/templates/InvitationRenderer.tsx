"use client";

import { MotionConfig } from "motion/react";
import { KratonArchTemplate } from "./AmertaPremium-KratonArch";
import { KratonStorybookTemplate } from "./AmertaPremium-KratonStorybook";
import { BalineseHeritageTemplate } from "./AmertaPremium-BalineseHeritage";
import { AtelierOverlapTemplate } from "./AmertaCustom-AtelierOverlap";
import { SmoothScrollProvider } from "@/components/public/SmoothScrollProvider";
import {
  SvaraEditorialTemplate,
  type InvitationData,
} from "./AmertaPremium-SvaraEditorial";

export type { InvitationData };

interface InvitationRendererProps {
  templateSlug?: string | null;
  productId?: string | null;
  data: InvitationData;
}

export function InvitationRenderer({
  templateSlug,
  productId,
  data,
}: InvitationRendererProps) {
  let template = <SvaraEditorialTemplate data={data} />;
  let isBalineseTemplate = false;

  if (
    templateSlug === "royal-balinese-heritage" ||
    templateSlug === "balinese-heritage" ||
    productId === "prod-royal-balinese-heritage"
  ) {
    template = <BalineseHeritageTemplate data={data} />;
    isBalineseTemplate = true;
  } else if (
    templateSlug === "kraton-arch" ||
    templateSlug === "amerta-classic" ||
    productId === "prod-kraton-arch" ||
    productId === "prod-amerta-classic"
  ) {
    template = <KratonArchTemplate data={data} />;
  } else if (
    templateSlug === "atelier-overlap" ||
    templateSlug === "amerta-atelier" ||
    productId === "prod-atelier-overlap" ||
    productId === "prod-amerta-atelier"
  ) {
    template = <AtelierOverlapTemplate data={data} />;
  } else if (
    templateSlug === "kraton-storybook" ||
    templateSlug === "royal-javanese" ||
    productId === "prod-kraton-storybook"
  ) {
    template = <KratonStorybookTemplate data={data} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      {isBalineseTemplate ? template : <SmoothScrollProvider>{template}</SmoothScrollProvider>}
    </MotionConfig>
  );
}
