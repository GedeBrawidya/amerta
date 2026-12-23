"use client";

import { MotionConfig } from "motion/react";
import { ArunaAtelierTemplate } from "../packages/premium/aruna-atelier/ArunaAtelierTemplate";
import { SekarKedatonTemplate } from "../packages/premium/sekar-kedaton/SekarKedatonTemplate";
import { PuriUdayanaTemplate } from "../packages/premium/puri-udayana/PuriUdayanaTemplate";
import { VillaOlivaTemplate } from "../packages/premium/villa-oliva/VillaOlivaTemplate";
import { YunshanNoirTemplate } from "../packages/classic/yunshan-noir/YunshanNoirTemplate";
import { YunshanPavilionTemplate } from "../packages/classic/yunshan-pavilion/YunshanPavilionTemplate";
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

  const skipSmoothScroll =
    resolvedKey === "puri-udayana" ||
    resolvedKey === "villa-oliva" ||
    resolvedKey === "yunshan-noir" ||
    resolvedKey === "yunshan-pavilion";

  let template = <SekarKedatonTemplate data={data} />;
  if (resolvedKey === "aruna-atelier") {
    template = <ArunaAtelierTemplate data={data} />;
  } else if (resolvedKey === "puri-udayana") {
    template = <PuriUdayanaTemplate data={data} />;
  } else if (resolvedKey === "villa-oliva") {
    template = <VillaOlivaTemplate data={data} />;
  } else if (resolvedKey === "yunshan-noir") {
    template = <YunshanNoirTemplate data={data} />;
  } else if (resolvedKey === "yunshan-pavilion") {
    template = <YunshanPavilionTemplate data={data} />;
  }

  return (
    <MotionConfig reducedMotion="user">
      {skipSmoothScroll ? (
        template
      ) : (
        <SmoothScrollProvider>{template}</SmoothScrollProvider>
      )}
    </MotionConfig>
  );
}
