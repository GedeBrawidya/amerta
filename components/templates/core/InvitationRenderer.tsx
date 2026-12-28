"use client";

import { MotionConfig } from "motion/react";
import { DayakModernTemplate } from "../packages/premium/dayak-modern/DayakModernTemplate";
import { SekarKedatonTemplate } from "../packages/premium/sekar-kedaton/SekarKedatonTemplate";
import { PuriUdayanaTemplate } from "../packages/premium/puri-udayana/PuriUdayanaTemplate";
import { VillaOlivaTemplate } from "../packages/premium/villa-oliva/VillaOlivaTemplate";
import { NilaPendopoTemplate } from "../packages/premium/nila-pendopo/NilaPendopoTemplate";
import { CasaBelliniTemplate } from "../packages/classic/casa-bellini/CasaBelliniTemplate";
import { TamanBotanicalTemplate } from "../packages/classic/taman-botanical/TamanBotanicalTemplate";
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
    resolvedKey === "dayak-modern" ||
    resolvedKey === "puri-udayana" ||
    resolvedKey === "villa-oliva" ||
    resolvedKey === "nila-pendopo" ||
    resolvedKey === "casa-bellini" ||
    resolvedKey === "taman-botanical" ||
    resolvedKey === "yunshan-noir" ||
    resolvedKey === "yunshan-pavilion";

  let template = <SekarKedatonTemplate data={data} />;
  if (resolvedKey === "dayak-modern") {
    template = <DayakModernTemplate data={data} />;
  } else if (resolvedKey === "puri-udayana") {
    template = <PuriUdayanaTemplate data={data} />;
  } else if (resolvedKey === "villa-oliva") {
    template = <VillaOlivaTemplate data={data} />;
  } else if (resolvedKey === "nila-pendopo") {
    template = <NilaPendopoTemplate data={data} />;
  } else if (resolvedKey === "casa-bellini") {
    template = <CasaBelliniTemplate data={data} />;
  } else if (resolvedKey === "taman-botanical") {
    template = <TamanBotanicalTemplate data={data} />;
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
