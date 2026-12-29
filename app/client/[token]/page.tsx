import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TemplateLiveEditor } from "@/components/public/TemplateLiveEditor";
import {
  formatBankAccountLegacyText,
  parseLegacyBankText,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { resolveTemplateKey } from "@/components/templates/core/template-registry";
import {
  getClientSubmissionByToken,
  getRawDataBundle,
} from "@/lib/db/repository";

export const metadata: Metadata = {
  title: "Portal Pengisian Data Undangan",
  robots: { index: false, follow: false },
};

async function ClientPortalContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [submission, bundle] = await Promise.all([
    getClientSubmissionByToken(token),
    getRawDataBundle(),
  ]);

  if (!submission) {
    notFound();
  }

  const product =
    bundle.products.find((p) => p.id === submission.product_id) ?? null;

  const uploadedUrls = submission.photos.map((p) => p.url);
  const fallbackCover =
    product?.media.find((m) => m.type === "image")?.url ??
    "/images/catalog-amerta-signature.jpg";
  const coverPhoto = uploadedUrls[0] ?? fallbackCover;
  const secondPhoto = uploadedUrls[1] ?? "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg";
  const galleryPool =
    uploadedUrls.length > 0
      ? uploadedUrls
      : [coverPhoto, secondPhoto, "/images/catalog-ivory-clean.jpg"];

  const initials = submission.client_label
    .split("&")
    .map((part) => part.trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .slice(0, 2)
    .join(" & ");

  const resolvedKey = resolveTemplateKey(product?.slug, product?.id);
  const isBalinese = resolvedKey === "puri-udayana";
  const isVillaOliva = resolvedKey === "villa-oliva";
  const isHaruMinka = resolvedKey === "haru-minka";
  const isChateauSolis = resolvedKey === "taman-botanical";
  const isNilaPendopo = resolvedKey === "nila-pendopo";
  const isChinese =
    resolvedKey === "yunshan-noir" || resolvedKey === "yunshan-pavilion";
  const akadParts = (submission.akad_info || "").split("·").map((s) => s.trim());
  const resepsiParts = (submission.resepsi_info || "").split("·").map((s) => s.trim());

  const legacyAccounts = parseLegacyBankText(
    submission.extra_notes,
    submission.client_label
  );

  const initialData: InvitationData = {
    coupleTitle: submission.client_label,
    monogram: initials || "",
    guestName: "Tamu Undangan",
    eventDateLabel: akadParts[0] || "",
    eventLocationLabel: resepsiParts[2] || resepsiParts[resepsiParts.length - 1] || "",
    targetDateIso: "",
    coverPhoto,
    quote3Lines: submission.opening_quote || "",
    groomName: submission.groom_name || "",
    groomParents: submission.groom_parents || "",
    groomPhoto: uploadedUrls[1] ?? coverPhoto,
    brideName: submission.bride_name || "",
    brideParents: submission.bride_parents || "",
    bridePhoto: uploadedUrls[2] ?? coverPhoto,
    loveStories: submission.love_story
      ? [
          {
            year: "",
            title: "Kisah Kami",
            body: submission.love_story,
          },
        ]
      : [],
    akadTitle: isBalinese
      ? "Upacara Pawiwahan"
      : isChinese
      ? "Upacara Tea Pai & Pemberkatan"
      : isNilaPendopo
      ? "Upacara Panggih & Ijab / Pemberkatan"
      : isChateauSolis
      ? "Ceremony & Vows"
      : isVillaOliva
      ? "Upacara Pemberkatan & Janji Suci"
      : isHaruMinka
      ? "Akad / Pemberkatan"
      : "Akad Nikah",
    akadInfo: submission.akad_info || "",
    event1Enabled: true,
    event1Date: akadParts[0] || "",
    event1Time: akadParts[1] || "",
    event1Venue: akadParts[2] || "",
    event1Address: akadParts[3] || "",
    resepsiTitle: isBalinese
      ? "Resepsi"
      : isNilaPendopo
      ? "Walimatul Ursy / Ngunduh Mantu & Resepsi"
      : isChateauSolis
      ? "Sunset Reception"
      : isVillaOliva
      ? "Jamuan Malam & Resepsi"
      : isHaruMinka
      ? "Resepsi Pernikahan"
      : isChinese
      ? "Jamuan Resepsi"
      : "Resepsi Pernikahan",
    resepsiInfo: submission.resepsi_info || "",
    event2Enabled: true,
    event2Date: resepsiParts[0] || "",
    event2Time: resepsiParts[1] || "",
    event2Venue: resepsiParts[2] || "",
    event2Address: resepsiParts[3] || "",
    mapsUrl: submission.maps_url || "",
    dressCodeTitle: "",
    dressCodeDescription: "",
    dressCodeColors: isBalinese
      ? [
          { hex: "#4A1F23", name: "Merah Marun" },
          { hex: "#C2954E", name: "Emas Bali" },
          { hex: "#9C4A33", name: "Terakota" },
          { hex: "#E6C586", name: "Krem Emas" },
        ]
      : isVillaOliva
      ? [
          { hex: "#1B332A", name: "Forest Pine" },
          { hex: "#2B2C2A", name: "Charcoal Noir" },
          { hex: "#D8C7A8", name: "Champagne Silk" },
          { hex: "#C9BEA9", name: "Warm Limestone" },
          { hex: "#6B7E72", name: "Muted Sage" },
        ]
      : isHaruMinka
      ? [
          { hex: "#EFE9DD", name: "Warm Kinari" },
          { hex: "#B8925A", name: "Kintsugi Gold" },
          { hex: "#6F7D6B", name: "Matcha Sage" },
          { hex: "#131E29", name: "Sumi Aiiro" },
        ]
      : isNilaPendopo
      ? [
          { hex: "#141D2B", name: "Nila Keraton" },
          { hex: "#C5A059", name: "Prada Gold" },
          { hex: "#E7DEC8", name: "Gading Halus" },
          { hex: "#7A563C", name: "Sogan Teduh" },
          { hex: "#6D7682", name: "Abu Merapi" },
        ]
      : isChateauSolis
      ? [
          { hex: "#1B2A3D", name: "Coastal Navy" },
          { hex: "#C79B52", name: "Riviera Ochre" },
          { hex: "#EDE4D5", name: "Sunlit Linen" },
          { hex: "#7B8D9E", name: "Slate Mist" },
          { hex: "#B87355", name: "Warm Terracotta" },
        ]
      : [
          { hex: "#092119", name: "Obsidian Green" },
          { hex: "#1C4D3C", name: "Emerald" },
          { hex: "#768772", name: "Sage" },
          { hex: "#A27A41", name: "Champagne Gold" },
          { hex: "#E7DCCC", name: "Warm Linen" },
        ],
    dressCodePhoto: secondPhoto,
    liveStreamSchedule: submission.akad_info || "",
    liveStreamUrl: "",
    videoUrl: "",
    galleryPhotos: galleryPool,
    closingQuote: submission.opening_quote || "",
    closingQuoteSource: "",
    closingGreeting: "",
    closingHashtag: "",
    giftPhoto: secondPhoto,
    bankAccountText: formatBankAccountLegacyText(legacyAccounts),
    giftAccounts: legacyAccounts.length > 0 ? legacyAccounts : undefined,
    giftConfirmWaNumber: submission.whatsapp_number || "",
    ...(submission.invitation_data as Partial<InvitationData> | undefined),
  };

  return (
    <TemplateLiveEditor
      mode="client"
      templateSlug={product?.slug ?? "sekar-kedaton"}
      productId={submission.product_id}
      productName={submission.product_name}
      initialData={initialData}
      submission={submission}
      product={product}
    />
  );
}

export default function ClientPortalPage(props: PageProps<"/client/[token]">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-muted">
          Memuat portal pengisian data...
        </div>
      }
    >
      <ClientPortalContent params={props.params} />
    </Suspense>
  );
}
