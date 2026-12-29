import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TemplateLiveEditor } from "@/components/public/TemplateLiveEditor";
import { TemplateUnavailableState } from "@/components/templates/core/TemplateUnavailableState";
import {
  hasTemplateInCode,
  resolveTemplateKey,
} from "@/components/templates/core/template-registry";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { getProductBySlug, getPublicSiteBundle } from "@/lib/db/repository";
import { resolveDemoMusicUrlForProduct } from "@/lib/demo-music";

export async function generateStaticParams() {
  const { products } = await getPublicSiteBundle();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return {
      title: "Demo Undangan Digital",
      robots: { index: false, follow: false },
    };
  }

  const title = `Demo ${product.nama} — Undangan Digital`;
  const description =
    product.deskripsi ||
    `Pratinjau langsung desain undangan pernikahan digital ${product.nama} dari Elve.`;
  const coverImage = product.media?.find((m) => m.type === "image")?.url;

  return {
    title,
    description,
    alternates: {
      canonical: `/demo/${product.slug}`,
    },
    openGraph: {
      title: `${title} | Elve`,
      description,
      url: `/demo/${product.slug}`,
      type: "website",
      locale: "id_ID",
      images: coverImage ? [{ url: coverImage, alt: product.nama }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Elve`,
      description,
      images: coverImage ? [coverImage] : undefined,
    },
  };
}

async function DemoContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ to?: string | string[] }>;
}) {
  const [{ slug }, query, { settings, demoMusicTracks }] = await Promise.all([
    params,
    searchParams,
    getPublicSiteBundle(),
  ]);
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const demoAudioUrl = resolveDemoMusicUrlForProduct(product, demoMusicTracks);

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
    "https://res.cloudinary.com/w5v9ktd6/video/upload/v1796877085/gemini_generated_video_a6c23c35.mp4";
  const guestParam = Array.isArray(query.to) ? query.to[0] : query.to;
  const guestName = guestParam?.trim() || "Bapak/Ibu/Saudara/i";

  const resolvedKey = resolveTemplateKey(product.slug, product.id);
  const isBali = resolvedKey === "puri-udayana";
  const isJawa = resolvedKey === "sekar-kedaton";
  const isVillaOliva = resolvedKey === "villa-oliva";
  const isHaruMinka = resolvedKey === "haru-minka";
  const isChateauSolis = resolvedKey === "taman-botanical";
  const isNilaPendopo = resolvedKey === "nila-pendopo";
  const isChinese =
    resolvedKey === "yunshan-noir" || resolvedKey === "yunshan-pavilion";
  const isEditorialTrio = isVillaOliva || isHaruMinka || isChateauSolis;

  const sixMonthsAhead = new Date();
  sixMonthsAhead.setMonth(sixMonthsAhead.getMonth() + 6);
  const demoDateLabel = sixMonthsAhead.toLocaleDateString("id-ID", {
    weekday: isChinese || isEditorialTrio ? "long" : undefined,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const demoTargetIso = sixMonthsAhead.toISOString();

  const demoData: InvitationData = {
    coupleTitle: isVillaOliva
      ? "Adrian & Clarissa"
      : isHaruMinka
      ? "Kenji & Hana"
      : isChateauSolis
      ? "Rafael & Camille"
      : isBali
      ? "Arya & Candra"
      : isJawa
      ? "Bagus & Sekar"
      : isChinese
      ? "Kevin & Mei"
      : "Nadia & Raka",
    monogram: isVillaOliva
      ? "A & C"
      : isHaruMinka
      ? "K & H"
      : isChateauSolis
      ? "R & C"
      : isBali
      ? "A & C"
      : isJawa
      ? "B & S"
      : isChinese
      ? "囍"
      : "N & R",
    guestName,
    eventDateLabel: demoDateLabel,
    eventLocationLabel: isVillaOliva
      ? "The Glasshouse Conservatory, Yogyakarta"
      : isHaruMinka
      ? "Komorebi Tea Pavilion, Bandung"
      : isChateauSolis
      ? "Villa Azure Terrace, Uluwatu, Bali"
      : isBali
      ? "Gianyar, Bali"
      : isJawa
      ? "Yogyakarta"
      : isChinese
      ? "The Imperial Pavilion · Jakarta"
      : "Jakarta Selatan",
    targetDateIso: demoTargetIso,
    coverPhoto,
    quote3Lines: isVillaOliva
      ? "Cinta yang tulus tidak tergesa oleh waktu; ia tumbuh tenang seperti cahaya pagi di balik kaca, menjadi rumah tempat dua jiwa selalu pulang."
      : isHaruMinka
      ? "Seperti kabut pagi yang memeluk lereng Gunung Fuji dengan tenang, cinta yang tulus tidak pernah tergesa—ia menetap, menghangatkan, dan menjadi tempat dua jiwa selalu pulang."
      : isChateauSolis
      ? "Seperti cahaya sore yang hangat di atas laut tenang, cinta yang tulus tidak perlu tergesa—ia cukup hadir, menetap, dan membuat segalanya terasa pulang."
      : isBali
      ? "Wahai pasangan suami istri, tetaplah bersatu dan jangan pernah terpisahkan; capailah kebahagiaan hidup bersama."
      : isChinese
      ? "Bǎi nián hǎo hé — seratus tahun harmonis bersama,\nDua keluarga dipersatukan dalam restu dan kehormatan,\nMenjalani setiap musim dengan kasih yang tak lekang waktu."
      : "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup agar kamu merasa tenteram di sisinya.",
    quoteSource: isVillaOliva
      ? "Villa Oliva Anthology"
      : isHaruMinka
      ? "Haru Minka · Ichigo Ichie"
      : isChateauSolis
      ? "Taman Botanical"
      : undefined,
    groomName: isVillaOliva
      ? "Adrian Pratama, B.Arch."
      : isHaruMinka
      ? "Kenji Mahendra, S.Ars."
      : isChateauSolis
      ? "Rafael Santoso, B.A."
      : isBali
      ? "I Putu Arya Pratama, S.T."
      : isJawa
      ? "R. Bagus Prasetyo, S.T."
      : isChinese
      ? "Kevin Wijaya, S.T."
      : "Raka Pratama, S.T.",
    groomParents: isVillaOliva
      ? "Putra pertama Bapak Hendrawan Pratama & Ibu Larasati Kusuma"
      : isHaruMinka
      ? "Putra pertama Bapak Wirawan Mahendra & Ibu Sekarwati"
      : isChateauSolis
      ? "Putra pertama Bapak Gunadi Santoso & Ibu Helena Wijaya"
      : isBali
      ? "Putra pertama dari Bpk. I Made Suardana & Ibu Ni Wayan Sari"
      : isChinese
      ? "Putra pertama dari Bpk. Hendra Wijaya & Ibu Ratna Kusuma"
      : "Putra pertama dari Bpk. Hendra Pratama & Ibu Sari Dewi",
    groomPhoto: secondPhoto,
    groomInstagram: "https://instagram.com",
    brideName: isVillaOliva
      ? "Clarissa Wijaya, M.Des."
      : isHaruMinka
      ? "Hana Nirmala, S.Ds."
      : isChateauSolis
      ? "Camille Hartono, M.A."
      : isBali
      ? "Ni Luh Putu Candra Dewi, S.Psi."
      : isJawa
      ? "R.A. Sekar Ayu, S.Psi."
      : isChinese
      ? "Mei Lin Tanoto, S.E."
      : "Nadia Kusuma, S.Psi.",
    brideParents: isVillaOliva
      ? "Putri kedua Bapak Gunawan Wijaya & Ibu Ratna Dewi"
      : isHaruMinka
      ? "Putri kedua Bapak Aditya Nirmala & Ibu Kartika Sari"
      : isChateauSolis
      ? "Putri kedua Bapak Wijaya Hartono & Ibu Maya Kusuma"
      : isBali
      ? "Putri kedua dari Bpk. I Nyoman Rai & Ibu Ni Ketut Ayu"
      : isChinese
      ? "Putri kedua dari Bpk. Budi Tanoto & Ibu Linda Santoso"
      : "Putri kedua dari Bpk. Budi Kusuma & Ibu Ratna Sari",
    bridePhoto: coverPhoto,
    brideInstagram: "https://instagram.com",
    loveStories: isVillaOliva
      ? [
          {
            year: "2021",
            title: "Pertemuan di Balik Hujan",
            body: "Sebuah sore di bulan November mempertemukan kami di teras sebuah perpustakaan seni di Yogyakarta. Tidak ada rencana besar—hanya dua cangkir kopi hangat dan percakapan ringan yang diam-diam terasa seperti pulang.",
          },
          {
            year: "2022",
            title: "Percakapan Tanpa Jeda",
            body: "Dari catatan kecil di sudut buku hingga perjalanan singkat melintasi kota-kota sunyi, kami belajar memahami irama masing-masing.",
          },
          {
            year: "2024",
            title: "Rumah yang Kita Bangun",
            body: "Di tengah kesibukan merancang masa depan, kami mulai menyusun mimpi yang sama—tempat yang teduh dan hangat untuk tumbuh bersama.",
          },
          {
            year: "2026",
            title: "Melangkah ke Selamanya",
            body: "Dengan restu kedua keluarga besar, kami siap membuka lembaran baru ini di The Glasshouse Conservatory, Yogyakarta.",
          },
        ]
      : [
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
    akadTitle: isVillaOliva
      ? "Upacara Pemberkatan & Janji Suci"
      : isHaruMinka
      ? "Akad / Pemberkatan"
      : isChateauSolis
      ? "Ceremony & Vows"
      : isBali
      ? "Upacara Pawiwahan"
      : isChinese
      ? "Upacara Tea Pai & Pemberkatan"
      : "Akad Nikah",
    akadInfo: isVillaOliva
      ? `${demoDateLabel} · 09.30 – 11.00 WIB · Conservatory Chapel, Jl. Kaliurang Km 9, Sleman, Yogyakarta`
      : isHaruMinka
      ? `${demoDateLabel} · 09.00 – 11.00 WIB · Komorebi Tea Pavilion, Jl. Bukit Pakar Timur No. 28, Bandung`
      : isChateauSolis
      ? `${demoDateLabel} · 15.30 – 16.45 WITA · Cliffside Terrace, Jl. Labuansait, Pecatu, Uluwatu, Bali`
      : isBali
      ? "Minggu, 20 Desember 2026 · 09.00 – 11.00 WITA · Puri Saren Agung, Ubud, Gianyar, Bali"
      : isChinese
      ? "Sabtu, 21 November 2026 · 09.00 – 11.30 WIB · Jade Heritage Hall, SCBD, Jakarta Selatan"
      : "Minggu, 20 Desember 2026 · 08.00 – 10.00 WIB · Masjid Al-Ikhlas, Kebayoran Baru, Jakarta Selatan",
    resepsiTitle: isVillaOliva
      ? "Jamuan Malam & Resepsi"
      : isHaruMinka
      ? "Resepsi Pernikahan"
      : isChateauSolis
      ? "Sunset Reception"
      : isChinese
      ? "Jamuan Resepsi"
      : "Resepsi Pernikahan",
    resepsiInfo: isVillaOliva
      ? `${demoDateLabel} · 18.00 – 21.00 WIB · The Orangery Ballroom, Jl. Kaliurang Km 9, Sleman, Yogyakarta`
      : isHaruMinka
      ? `${demoDateLabel} · 18.00 – 21.00 WIB · Minka Garden Hall, Jl. Bukit Pakar Timur No. 28, Bandung`
      : isChateauSolis
      ? `${demoDateLabel} · 18.00 – 21.30 WITA · Villa Azure Pavilion, Jl. Labuansait, Pecatu, Uluwatu, Bali`
      : isBali
      ? "Minggu, 20 Desember 2026 · 12.00 – 15.00 WITA · Taman Air Tirta Gangga, Bali"
      : isChinese
      ? "Sabtu, 21 November 2026 · 18.30 – 21.30 WIB · The Imperial Grand Ballroom, SCBD, Jakarta Selatan"
      : "Minggu, 20 Desember 2026 · 11.00 – 14.00 WIB · Glasshouse Pavilion, Senopati, Jakarta Selatan",
    mapsUrl: "https://maps.google.com",
    dressCodeColors: isVillaOliva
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
    liveStreamSchedule: "Minggu, 20 Desember 2026 · Pukul 08.30 WIB",
    liveStreamUrl: "https://youtube.com",
    videoUrl,
    ...(demoAudioUrl ? { audioUrl: demoAudioUrl } : {}),
    galleryPhotos: Array.from(
      { length: isChateauSolis || isHaruMinka ? 9 : 12 },
      (_, i) => {
        const pool = [coverPhoto, secondPhoto, thirdPhoto];
        return pool[i % pool.length];
      }
    ),
    closingQuote: isEditorialTrio
      ? "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami."
      : isChinese
      ? "Merupakan kehormatan dan kebahagiaan besar bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami."
      : "Semoga Allah menghimpun yang terserak dari keduanya, memberkati mereka berdua, dan meningkatkan kualitas keturunan mereka.",
    closingQuoteSource: isVillaOliva
      ? "Dengan Penuh Kasih"
      : isHaruMinka
      ? "Dengan Penuh Syukur & Kasih"
      : isChateauSolis
      ? "With Love from Uluwatu"
      : isChinese
      ? "Terima Kasih · 謝謝"
      : "Doa Pengantin",
    closingHashtag: isVillaOliva
      ? "VillaOlivaAdrianClarissa"
      : isHaruMinka
      ? "HaruMinkaKenjiHana"
      : isChateauSolis
      ? "ChateauSolisRafaelCamille"
      : undefined,
    giftPhoto: secondPhoto,
    bankAccountText: isVillaOliva
      ? "BCA · 5480219374 · a.n. Adrian Pratama\nMandiri · 1370019482650 · a.n. Clarissa Wijaya"
      : isHaruMinka
      ? "BCA · 7740182935 · a.n. Kenji Mahendra\nMandiri · 1310029481726 · a.n. Hana Nirmala"
      : isChateauSolis
      ? "BCA · 6190482713 · a.n. Rafael Santoso\nBNI · 0842193756 · a.n. Camille Hartono"
      : isChinese
      ? "BCA · 8820194821 · a.n. Kevin Wijaya"
      : "BCA · 1234567890 · a.n. Nadia Kusuma",
    giftConfirmWaNumber: settings.whatsapp_number || "6285190044083",
    backHref: "/catalog",
    backLabel: "Kembali ke Katalog",
  };

  const nilaOverrides: Partial<InvitationData> = isNilaPendopo
    ? {
        coupleTitle: "Raka & Sekar",
        monogram: "R & S",
        eventDateLabel: sixMonthsAhead.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        eventLocationLabel: "Pendopo Ageng, Yogyakarta",
        quote3Lines:
          "Sebagaimana dua sisi yang saling melengkapi dalam satu harmoni, semoga langkah kami senantiasa rukun, teduh, dan berumur panjang dalam kasih yang tak lekang oleh waktu.",
        quoteSource: "Serat Tresna · Yogyakarta",
        groomName: "Raka Mahendra, S.T.",
        groomParents: "Putra pertama Bapak Suryo Mahendra & Ibu Endang Pratiwi",
        brideName: "Sekar Kinanti, S.Ars.",
        brideParents: "Putri kedua Bapak Bambang Kusumo & Ibu Retno Wulandari",
        loveStories: [
          {
            year: "2021",
            title: "Pertemuan di Sudut Kota",
            body: "Sore itu hujan turun pelan di sebuah kedai kopi kecil dekat alun-alun. Dua orang asing berbagi satu payung dan satu obrolan ringan yang terasa seperti sudah saling mengenal sejak lama.",
          },
          {
            year: "2022",
            title: "Tumbuh dalam Teduh",
            body: "Hari-hari berikutnya diisi percakapan panjang dan jalan kaki sore. Tanpa tergesa, kami belajar bahwa rasa nyaman adalah bentuk cinta yang paling jujur.",
          },
          {
            year: "2025",
            title: "Restu Dua Keluarga",
            body: "Dengan hati yang mantap, kami memperkenalkan satu sama lain pada keluarga masing-masing. Restu itu hadir dengan sangat sederhana dan menenangkan.",
          },
          {
            year: "2026",
            title: "Melangkah Menuju Pendopo",
            body: "Kini kami bersiap melangkah bersama di Pendopo Ageng, Yogyakarta. Kehadiran dan doa Anda adalah hadiah paling indah bagi kami.",
          },
        ],
        akadTitle: "Upacara Panggih & Ijab / Pemberkatan",
        akadInfo: `${sixMonthsAhead.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · 08.30 – 10.30 WIB · Pendopo Ageng, Jl. Rotowijayan No. 12, Kraton, Yogyakarta`,
        resepsiTitle: "Walimatul Ursy / Ngunduh Mantu & Resepsi",
        resepsiInfo: `${sixMonthsAhead.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · 18.30 – 21.00 WIB · Bangsal Kencana, Jl. Rotowijayan No. 12, Kraton, Yogyakarta`,
        dressCodeColors: [
          { hex: "#141D2B", name: "Nila Keraton" },
          { hex: "#C5A059", name: "Prada Gold" },
          { hex: "#E7DEC8", name: "Gading Halus" },
          { hex: "#7A563C", name: "Sogan Teduh" },
          { hex: "#6D7682", name: "Abu Merapi" },
        ],
        closingQuote:
          "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi langkah baru kami.",
        closingQuoteSource: "Matur Nuwun · Dengan Hormat",
        closingHashtag: "KratonNilaRakaSekar",
        bankAccountText:
          "BCA · 8210493756 · a.n. Raka Mahendra\nBRI · 023101004582539 · a.n. Sekar Kinanti",
      }
    : {};

  return (
    <TemplateLiveEditor
      mode="demo"
      templateSlug={product.slug}
      productId={product.id}
      productName={product.nama}
      initialData={{ ...demoData, ...nilaOverrides }}
      product={product}
      adminWhatsappNumber={settings.whatsapp_number}
    />
  );
}

export default function DemoPage(props: PageProps<"/demo/[slug]">) {
  return (
    <Suspense fallback={null}>
      <DemoContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
