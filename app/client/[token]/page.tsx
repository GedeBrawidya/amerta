import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TemplateLiveEditor } from "@/components/public/TemplateLiveEditor";
import type { InvitationData } from "@/components/templates/core/invitation-types";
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
  const secondPhoto = uploadedUrls[1] ?? "/images/hero-amerta.jpg";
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

  const initialData: InvitationData = {
    coupleTitle: submission.client_label,
    monogram: initials || "A",
    guestName: "Tamu Undangan",
    eventDateLabel: submission.akad_info.split("·")[0]?.trim() || "Hari Bahagia",
    eventLocationLabel:
      submission.resepsi_info.split("·").pop()?.trim() || "Indonesia",
    targetDateIso: "2026-12-20T09:00:00+07:00",
    coverPhoto,
    quote3Lines:
      submission.opening_quote ||
      "Dengan memohon rahmat dan ridho-Nya, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri hari bahagia kami.",
    groomName: submission.groom_name || "Nama Mempelai Pria",
    groomParents: submission.groom_parents || "Putra dari Bpk. ... & Ibu ...",
    groomPhoto: uploadedUrls[1] ?? coverPhoto,
    brideName: submission.bride_name || "Nama Mempelai Wanita",
    brideParents: submission.bride_parents || "Putri dari Bpk. ... & Ibu ...",
    bridePhoto: uploadedUrls[2] ?? coverPhoto,
    loveStories: [
      {
        year: "CHAPTER 01",
        title: "Pertemuan Pertama",
        body:
          submission.love_story ||
          "Dua perjalanan hidup yang akhirnya dipertemukan dalam satu ikatan suci.",
      },
    ],
    akadTitle: "Akad Nikah",
    akadInfo: submission.akad_info || "Hari, Tanggal · Jam · Lokasi Akad",
    resepsiTitle: "Resepsi Pernikahan",
    resepsiInfo: submission.resepsi_info || "Hari, Tanggal · Jam · Lokasi Resepsi",
    mapsUrl: submission.maps_url || "https://maps.google.com",
    dressCodeColors: [
      { hex: "#092119", name: "Obsidian Green" },
      { hex: "#1C4D3C", name: "Emerald" },
      { hex: "#768772", name: "Sage" },
      { hex: "#A27A41", name: "Champagne Gold" },
      { hex: "#E7DCCC", name: "Warm Linen" },
    ],
    dressCodePhoto: secondPhoto,
    liveStreamSchedule: submission.akad_info || "Siaran Langsung Pernikahan",
    liveStreamUrl: "https://youtube.com",
    videoUrl: "/videos/hero-amerta.mp4",
    galleryPhotos: galleryPool,
    closingQuote:
      submission.opening_quote ||
      "Terima kasih atas doa restu dan kehadiran Bapak/Ibu/Saudara/i.",
    closingQuoteSource: submission.client_label,
    giftPhoto: secondPhoto,
    bankAccountText:
      submission.extra_notes || "Bank · No. Rekening · a.n. Nama",
    giftConfirmWaNumber:
      submission.whatsapp_number || bundle.settings.whatsapp_number,
    ...(submission.invitation_data as Partial<InvitationData> | undefined),
  };

  return (
    <TemplateLiveEditor
      mode="client"
      templateSlug={product?.slug ?? "kraton-storybook"}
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
