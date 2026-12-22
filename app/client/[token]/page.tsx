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

  const slugLower = (product?.slug ?? "").toLowerCase();
  const isBalinese = slugLower.includes("balinese") || slugLower.includes("bali");
  const akadParts = (submission.akad_info || "").split("·").map((s) => s.trim());
  const resepsiParts = (submission.resepsi_info || "").split("·").map((s) => s.trim());

  const initialData: InvitationData = {
    coupleTitle: submission.client_label,
    monogram: initials || "A",
    guestName: "Tamu Undangan",
    eventDateLabel: akadParts[0] || "Hari Bahagia",
    eventLocationLabel: resepsiParts[2] || resepsiParts[resepsiParts.length - 1] || "Indonesia",
    targetDateIso: "2026-12-20T09:00:00+08:00",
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
    akadTitle: isBalinese ? "Upacara Pawiwahan" : "Akad Nikah",
    akadInfo: submission.akad_info || "Hari, Tanggal · Jam · Lokasi Akad",
    event1Enabled: true,
    event1Date: akadParts[0] || "",
    event1Time: akadParts[1] || "",
    event1Venue: akadParts[2] || "",
    event1Address: akadParts[3] || "",
    resepsiTitle: isBalinese ? "Resepsi" : "Resepsi Pernikahan",
    resepsiInfo: submission.resepsi_info || "Hari, Tanggal · Jam · Lokasi Resepsi",
    event2Enabled: true,
    event2Date: resepsiParts[0] || "",
    event2Time: resepsiParts[1] || "",
    event2Venue: resepsiParts[2] || "",
    event2Address: resepsiParts[3] || "",
    mapsUrl: submission.maps_url || "https://maps.google.com",
    dressCodeTitle: isBalinese ? "Warna Kehangatan Bali" : "Dress Code",
    dressCodeDescription: isBalinese
      ? "Mohon berkenan mengenakan busana adat Bali, kebaya, atau pakaian bernuansa hangat pilihan."
      : "Kami mengundang Bapak/Ibu/Saudara/i untuk hadir dalam nuansa warna berikut.",
    dressCodeColors: isBalinese
      ? [
          { hex: "#4A1F23", name: "Merah Marun" },
          { hex: "#C2954E", name: "Emas Bali" },
          { hex: "#9C4A33", name: "Terakota" },
          { hex: "#E6C586", name: "Krem Emas" },
        ]
      : [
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
    closingQuoteSource: isBalinese ? "Kami yang berbahagia" : submission.client_label,
    closingGreeting: isBalinese ? "Om Shanti Shanti Shanti Om" : "",
    closingHashtag: "",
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
