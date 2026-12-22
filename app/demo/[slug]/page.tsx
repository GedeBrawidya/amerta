import { notFound } from "next/navigation";
import Image from "next/image";
import { Suspense } from "react";
import { TemplateLiveEditor } from "@/components/public/TemplateLiveEditor";
import { TemplateUnavailableState } from "@/components/templates/core/TemplateUnavailableState";
import { hasTemplateInCode } from "@/components/templates/core/template-registry";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { getProductBySlug, getPublicSiteBundle } from "@/lib/db/repository";

export async function generateStaticParams() {
  const { products } = await getPublicSiteBundle();
  return products.map((p) => ({ slug: p.slug }));
}

async function DemoContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string | string[] }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  if (!hasTemplateInCode(product.slug, product.id)) {
    return (
      <TemplateUnavailableState
        productName={product.nama}
        templateSlug={product.slug}
      />
    );
  }

  const productImages = product.media
    .filter((m) => m.type === "image")
    .map((m) => m.url);
  const coverPhoto =
    productImages[0] ?? "/images/catalog-amerta-signature.jpg";
  const secondPhoto = productImages[1] ?? coverPhoto;
  const thirdPhoto = productImages[2] ?? coverPhoto;
  const videoUrl =
    product.media.find((m) => m.type === "video")?.url ??
    "/videos/hero-amerta.mp4";
  const guestParam = Array.isArray(query.to) ? query.to[0] : query.to;
  const guestName = guestParam?.trim() || "Bapak/Ibu/Saudara/i";

  const isBali =
    product.slug.includes("balinese") || product.slug.includes("bali");
  const isJawa =
    product.slug.includes("kraton") || product.slug.includes("jawa");

  const demoData: InvitationData = {
    coupleTitle: isBali
      ? "Arya & Candra"
      : isJawa
      ? "Bagus & Sekar"
      : "Nadia & Raka",
    monogram: isBali ? "A & C" : isJawa ? "B & S" : "N & R",
    guestName,
    eventDateLabel: "20 Desember 2026",
    eventLocationLabel: isBali
      ? "Gianyar, Bali"
      : isJawa
      ? "Yogyakarta"
      : "Jakarta Selatan",
    targetDateIso: "2026-12-20T09:00:00+07:00",
    coverPhoto,
    quote3Lines: isBali
      ? "Wahai pasangan suami istri, tetaplah bersatu dan jangan pernah terpisahkan; capailah kebahagiaan hidup bersama."
      : "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup agar kamu merasa tenteram di sisinya.",
    groomName: isBali
      ? "I Putu Arya Pratama, S.T."
      : isJawa
      ? "R. Bagus Prasetyo, S.T."
      : "Raka Pratama, S.T.",
    groomParents: isBali
      ? "Putra pertama dari Bpk. I Made Suardana & Ibu Ni Wayan Sari"
      : "Putra pertama dari Bpk. Hendra Pratama & Ibu Sari Dewi",
    groomPhoto: secondPhoto,
    groomInstagram: "https://instagram.com",
    brideName: isBali
      ? "Ni Luh Putu Candra Dewi, S.Psi."
      : isJawa
      ? "R.A. Sekar Ayu, S.Psi."
      : "Nadia Kusuma, S.Psi.",
    brideParents: isBali
      ? "Putri kedua dari Bpk. I Nyoman Rai & Ibu Ni Ketut Ayu"
      : "Putri kedua dari Bpk. Budi Kusuma & Ibu Ratna Sari",
    bridePhoto: coverPhoto,
    brideInstagram: "https://instagram.com",
    loveStories: [
      {
        year: "2022",
        title: "Pertemuan Pertama",
        body: "Dipertemukan di sebuah pameran arsitektur di Jakarta Selatan yang menjadi awal percakapan panjang.",
      },
      {
        year: "2024",
        title: "Langkah Sejalan",
        body: "Menjalani dua tahun penuh cerita, belajar saling memahami, dan tumbuh bersama.",
      },
      {
        year: "2025",
        title: "Lamaran Hangat",
        body: "Di hadapan kedua keluarga besar, niat baik itu diikat dalam sebuah lamaran sederhana.",
      },
      {
        year: "2026",
        title: "Hari Bahagia",
        body: "Memulai babak baru sebagai keluarga dengan doa restu orang-orang tercinta.",
      },
    ],
    akadTitle: isBali ? "Upacara Pawiwahan" : "Akad Nikah",
    akadInfo: isBali
      ? "Minggu, 20 Desember 2026 · 09.00 – 11.00 WITA · Puri Saren Agung, Ubud, Gianyar, Bali"
      : "Minggu, 20 Desember 2026 · 08.00 – 10.00 WIB · Masjid Al-Ikhlas, Kebayoran Baru, Jakarta Selatan",
    resepsiTitle: "Resepsi Pernikahan",
    resepsiInfo: isBali
      ? "Minggu, 20 Desember 2026 · 12.00 – 15.00 WITA · Taman Air Tirta Gangga, Bali"
      : "Minggu, 20 Desember 2026 · 11.00 – 14.00 WIB · Glasshouse Pavilion, Senopati, Jakarta Selatan",
    mapsUrl: "https://maps.google.com",
    dressCodeColors: [
      { hex: "#092119", name: "Obsidian Green" },
      { hex: "#1C4D3C", name: "Emerald" },
      { hex: "#768772", name: "Sage" },
      { hex: "#A27A41", name: "Champagne Gold" },
      { hex: "#E7DCCC", name: "Warm Linen" },
    ],
    dressCodePhoto: secondPhoto,
    liveStreamSchedule: "Minggu, 20 Desember 2026 · Pukul 08.30 WIB",
    liveStreamUrl: "https://youtube.com",
    videoUrl,
    galleryPhotos: Array.from({ length: 12 }, (_, i) => {
      const pool = [coverPhoto, secondPhoto, thirdPhoto];
      return pool[i % pool.length];
    }),
    closingQuote:
      "Semoga Allah menghimpun yang terserak dari keduanya, memberkati mereka berdua, dan meningkatkan kualitas keturunan mereka.",
    closingQuoteSource: "Doa Pengantin",
    giftPhoto: secondPhoto,
    bankAccountText: "BCA · 1234567890 · a.n. Nadia Kusuma",
    giftConfirmWaNumber: "6281234567890",
    backHref: "/catalog",
    backLabel: "Kembali ke Katalog",
  };

  return (
    <TemplateLiveEditor
      mode="demo"
      templateSlug={product.slug}
      productId={product.id}
      productName={product.nama}
      initialData={demoData}
      product={product}
    />
  );
}

export default function DemoPage(props: PageProps<"/demo/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-midnight">
          <Image
            src="/images/amerta-white.png"
            alt="Amerta"
            width={180}
            height={71}
            priority
            className="h-auto w-36 object-contain sm:w-44"
          />
        </div>
      }
    >
      <DemoContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
