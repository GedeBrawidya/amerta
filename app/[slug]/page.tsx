import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvitationRenderer } from "@/components/templates/core/InvitationRenderer";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import {
  getClientSubmissionBySlug,
  getRawDataBundle,
} from "@/lib/db/repository";

function isSubmissionExpired(expiresAt: string | null): boolean {
  if (!expiresAt) return false;
  const ts = new Date(expiresAt).getTime();
  return !Number.isNaN(ts) && ts < Date.now();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const submission = await getClientSubmissionBySlug(slug);
  if (!submission || isSubmissionExpired(submission.expires_at)) {
    return {
      title: "Undangan Tidak Tersedia",
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${submission.client_label} — Undangan Digital Amerta`,
    description:
      submission.opening_quote ||
      `Undangan pernikahan digital ${submission.client_label}.`,
    robots: { index: false, follow: false },
  };
}

async function ClientInvitationContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [submission, bundle] = await Promise.all([
    getClientSubmissionBySlug(slug),
    getRawDataBundle(),
  ]);

  if (!submission || isSubmissionExpired(submission.expires_at)) {
    notFound();
  }

  const product = bundle.products.find((p) => p.id === submission.product_id);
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

  const invitationData: InvitationData = {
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
    groomName: submission.groom_name || submission.client_label,
    groomParents: submission.groom_parents,
    groomPhoto: uploadedUrls[1] ?? coverPhoto,
    brideName: submission.bride_name || submission.client_label,
    brideParents: submission.bride_parents,
    bridePhoto: uploadedUrls[2] ?? coverPhoto,
    loveStories: [
      {
        year: "CHAPTER 01",
        title: "Kisah Kami",
        body:
          submission.love_story ||
          "Dua perjalanan hidup yang akhirnya dipertemukan dalam satu ikatan suci.",
      },
      {
        year: "CHAPTER 02",
        title: "Menuju Pelaminan",
        body: "Melangkah bersama dengan penuh rasa syukur dan doa restu keluarga.",
      },
    ],
    akadTitle: "Akad Nikah",
    akadInfo: submission.akad_info || "Informasi acara akad",
    resepsiTitle: "Resepsi",
    resepsiInfo: submission.resepsi_info || "Informasi acara resepsi",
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
      submission.extra_notes || "Informasi tanda kasih tersedia",
    giftConfirmWaNumber:
      submission.whatsapp_number || bundle.settings.whatsapp_number,
    ...(submission.invitation_data as Partial<InvitationData> | undefined),
  };

  return (
    <InvitationRenderer
      templateSlug={product?.slug}
      productId={submission.product_id}
      productName={product?.nama ?? submission.product_name}
      data={invitationData}
    />
  );
}

export default function ClientInvitationPage(props: PageProps<"/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-midnight text-sm text-ice">
          Memuat undangan...
        </div>
      }
    >
      <ClientInvitationContent params={props.params} />
    </Suspense>
  );
}
