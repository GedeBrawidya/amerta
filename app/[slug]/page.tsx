import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvitationQrPassFloating } from "@/components/public/InvitationQrPassFloating";
import { InvitationRenderer } from "@/components/templates/core/InvitationRenderer";
import {
  formatBankAccountLegacyText,
  parseLegacyBankText,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import {
  getClientSubmissionBySlug,
  getRawDataBundle,
  incrementClientSlugOpenCount,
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
    title: `${submission.client_label} — Undangan Digital Elve`,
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

  if (submission.is_paused) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 py-16 text-center text-midnight">
        <div className="max-w-md rounded-2xl border border-hairline bg-white p-8 shadow-sm">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            Sedang Dijeda
          </p>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-midnight">
            {submission.client_label}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Undangan ini sedang dalam peninjauan atau dijeda sementara. Silakan
            hubungi mempelai atau admin untuk informasi lebih lanjut.
          </p>
        </div>
      </main>
    );
  }

  // Count each real visit to the published client invitation URL
  void incrementClientSlugOpenCount(slug).catch(() => {});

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

  const akadParts = (submission.akad_info || "").split("·").map((s) => s.trim());
  const resepsiParts = (submission.resepsi_info || "").split("·").map((s) => s.trim());
  const legacyAccounts = parseLegacyBankText(
    submission.extra_notes,
    submission.client_label
  );

  const invitationData: InvitationData = {
    coupleTitle: submission.client_label,
    monogram: initials || "",
    guestName: "Tamu Undangan",
    eventDateLabel: akadParts[0] || "",
    eventLocationLabel:
      resepsiParts[2] || resepsiParts[resepsiParts.length - 1] || "",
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
    akadTitle: "Akad Nikah",
    akadInfo: submission.akad_info || "",
    event1Enabled: Boolean(submission.akad_info?.trim()),
    event1Date: akadParts[0] || "",
    event1Time: akadParts[1] || "",
    event1Venue: akadParts[2] || "",
    event1Address: akadParts[3] || "",
    resepsiTitle: "Resepsi",
    resepsiInfo: submission.resepsi_info || "",
    event2Enabled: Boolean(submission.resepsi_info?.trim()),
    event2Date: resepsiParts[0] || "",
    event2Time: resepsiParts[1] || "",
    event2Venue: resepsiParts[2] || "",
    event2Address: resepsiParts[3] || "",
    mapsUrl: submission.maps_url || "",
    dressCodeTitle: "",
    dressCodeDescription: "",
    dressCodeColors: [],
    dressCodePhoto: secondPhoto,
    liveStreamSchedule: "",
    liveStreamUrl: "",
    videoUrl: "",
    galleryPhotos: galleryPool,
    closingQuote: "",
    closingQuoteSource: "",
    closingGreeting: "",
    closingHashtag: "",
    giftPhoto: secondPhoto,
    bankAccountText: formatBankAccountLegacyText(legacyAccounts),
    giftAccounts: legacyAccounts.length > 0 ? legacyAccounts : undefined,
    giftConfirmWaNumber: submission.whatsapp_number || "",
    emptyWhenBlank: true,
    ...(submission.invitation_data as Partial<InvitationData> | undefined),
  };

  const guestTier = submission.guest_system_tier ?? "default";

  return (
    <>
      <InvitationRenderer
        templateSlug={product?.slug}
        productId={submission.product_id}
        productName={product?.nama ?? submission.product_name}
        data={invitationData}
      />
      {guestTier !== "default" && (
        <InvitationQrPassFloating
          coupleLabel={submission.client_label}
          tier={guestTier}
          guests={submission.guests ?? []}
        />
      )}
    </>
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
