"use client";

import { MotionConfig } from "motion/react";
import { SvaraEditorialTemplate } from "../packages/premium/svara-editorial/SvaraEditorialTemplate";
import { KratonStorybookTemplate } from "../packages/premium/kraton-storybook/KratonStorybookTemplate";
import { BalineseHeritageTemplate } from "../packages/premium/balinese-heritage/BalineseHeritageTemplate";
import { TemplateUnavailableState } from "./TemplateUnavailableState";
import { SmoothScrollProvider } from "@/components/public/SmoothScrollProvider";
import type { InvitationData } from "./invitation-types";
import { resolveTemplateKey } from "./template-registry";

export type { InvitationData };

interface InvitationRendererProps {
  templateSlug?: string | null;
  productId?: string | null;
  productName?: string | null;
  data: InvitationData;
}

export function InvitationRenderer({
  templateSlug,
  productId,
  productName,
  data,
}: InvitationRendererProps) {
  const resolvedKey = resolveTemplateKey(templateSlug, productId);

  if (!resolvedKey) {
    return (
      <TemplateUnavailableState
        productName={productName}
        templateSlug={templateSlug}
      />
    );
  }

  const isBalineseTemplate = resolvedKey === "balinese-heritage";

  let template = <KratonStorybookTemplate data={data} />;
  if (resolvedKey === "svara-editorial") {
    template = <SvaraEditorialTemplate data={data} />;
  } else if (resolvedKey === "balinese-heritage") {
    template = <BalineseHeritageTemplate data={data} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      {isBalineseTemplate ? (
        template
      ) : (
        <SmoothScrollProvider>{template}</SmoothScrollProvider>
      )}
    </MotionConfig>
  );
}
