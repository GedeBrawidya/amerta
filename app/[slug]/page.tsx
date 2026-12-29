import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeviceApprovalGate } from "@/components/public/DeviceApprovalGate";
import {
  InvitationQrPassFloating,
  type PublicResolvedGuestPass,
} from "@/components/public/InvitationQrPassFloating";
import { PrivateCoverGate } from "@/components/public/PrivateCoverGate";
import { InvitationRenderer } from "@/components/templates/core/InvitationRenderer";
import {
  formatBankAccountLegacyText,
  parseLegacyBankText,
} from "@/components/templates/core/gift-utils";
import type { InvitationData } from "@/components/templates/core/invitation-types";
import { getOrCreatePendingAccessRequest } from "@/lib/access-requests";
import {
  bindGuestDeviceAndMarkOpened,
  getClientSubmissionBySlug,
  getPublicSiteBundle,
  incrementClientSlugOpenCount,
  listInvitationWishesBySlug,
  markGuestOpenedById,
} from "@/lib/db/repository";
import {
  ensureGuestTicketFields,
  makeTicketCodeFromSeed,
} from "@/lib/guest-ticket";
import { generateDeviceId, getDeviceCookieName } from "@/lib/private-link";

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
      submission.is_private_link
        ? `Undangan pernikahan privat ${submission.client_label}.`
        : submission.opening_quote ||
          `Undangan pernikahan digital ${submission.client_label}.`,
    robots: { index: false, follow: false },
  };
}

async function ClientInvitationContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ p?: string; to?: string; gid?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [submission, bundle, savedWishes] = await Promise.all([
    getClientSubmissionBySlug(slug),
    getPublicSiteBundle(),
    listInvitationWishesBySlug(slug, 200),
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

  const product = bundle.products.find((p) => p.id === submission.product_id);
  const uploadedUrls = submission.photos.map((p) => p.url);
  const fallbackCover =
    product?.media.find((m) => m.type === "image")?.url ??
    "/images/catalog-amerta-signature.jpg";

  const coverPhoto = uploadedUrls[0] ?? fallbackCover;
  const secondPhoto = uploadedUrls[1] ?? "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg";
  const initials = submission.client_label
    .split("&")
    .map((part) => part.trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .slice(0, 2)
    .join(" & ");

  const accessToken = typeof sp.p === "string" ? sp.p.trim() : "";
  const isPrivate = Boolean(submission.is_private_link);
  let resolvedGuestName =
    typeof sp.to === "string" && sp.to.trim() ? sp.to.trim() : "Tamu Undangan";

  // SERVER-SIDE PRIVATE LINK PROTECTION:
  // Never pass full invitationData into HTML/RSC payload when locked.
  if (isPrivate) {
    if (!accessToken) {
      return (
        <PrivateCoverGate
          coupleTitle={submission.client_label}
          monogram={initials}
          coverPhoto={coverPhoto}
          ownerWhatsappNumber={submission.whatsapp_number}
          reason="missing"
        />
      );
    }

    const matchedGuest = (submission.guests ?? []).find(
      (g) => g.access_token === accessToken
    );
    if (!matchedGuest) {
      return (
        <PrivateCoverGate
          coupleTitle={submission.client_label}
          monogram={initials}
          coverPhoto={coverPhoto}
          ownerWhatsappNumber={submission.whatsapp_number}
          reason="invalid"
        />
      );
    }

    resolvedGuestName = matchedGuest.name;
    const cookieStore = await cookies();
    const headerStore = await headers();
    const cookieName = getDeviceCookieName(slug);
    const cookieDeviceId = cookieStore.get(cookieName)?.value?.trim();
    const userAgent = headerStore.get("user-agent") ?? "";
    const boundDevices = matchedGuest.bound_devices ?? [];

    const isAllowedDevice =
      cookieDeviceId &&
      boundDevices.some((d) => d.device_id === cookieDeviceId);

    const isLinkPreviewBot =
      /whatsapp|telegrambot|facebookexternalhit|twitterbot|slackbot|discordbot|linkedinbot|googlebot|bingbot/i.test(
        userAgent
      );

    if (boundDevices.length === 0) {
      // Only bind first device when opened by an actual browser with cookie or non-bot UA
      // so WhatsApp/Telegram link-preview bots cannot hijack the guest's device slot.
      if (!isLinkPreviewBot && cookieDeviceId) {
        await bindGuestDeviceAndMarkOpened({
          slug,
          accessToken,
          deviceId: cookieDeviceId,
          userAgent,
          approvedVia: "first-open",
        });
      }
    } else if (!isAllowedDevice) {
      // Different device than bound device(s) — lock content & show approval gate
      const allowRequests = submission.allow_access_requests ?? true;
      const pendingDeviceId = cookieDeviceId || generateDeviceId();
      let requestCode: string | null = null;
      if (allowRequests) {
        const reqRecord = await getOrCreatePendingAccessRequest({
          submissionId: submission.id,
          guestId: matchedGuest.id,
          guestName: matchedGuest.name,
          deviceId: pendingDeviceId,
          userAgent,
        });
        requestCode = reqRecord.request_code;
      }

      return (
        <DeviceApprovalGate
          slug={slug}
          coupleTitle={submission.client_label}
          guestName={matchedGuest.name}
          accessToken={accessToken}
          ownerWhatsappNumber={submission.whatsapp_number}
          allowAccessRequests={allowRequests}
          initialRequestCode={requestCode}
          initialDeviceId={pendingDeviceId}
        />
      );
    } else {
      // Approved/bound device returning — ensure opened_at recorded
      await markGuestOpenedById(slug, matchedGuest.id).catch(() => {});
    }
  } else {
    // Public mode: still track guest open if ?p= or ?gid= matches
    if (accessToken) {
      const matched = (submission.guests ?? []).find(
        (g) => g.access_token === accessToken
      );
      if (matched) {
        resolvedGuestName = matched.name;
        void markGuestOpenedById(slug, matched.id).catch(() => {});
      }
    } else if (typeof sp.gid === "string" && sp.gid.trim()) {
      void markGuestOpenedById(slug, sp.gid.trim()).catch(() => {});
    }
  }

  // Count each real visit to the published client invitation URL
  void incrementClientSlugOpenCount(slug).catch(() => {});

  const galleryPool =
    uploadedUrls.length > 0
      ? uploadedUrls
      : [coverPhoto, secondPhoto, "/images/catalog-ivory-clean.jpg"];

  const akadParts = (submission.akad_info || "").split("·").map((s) => s.trim());
  const resepsiParts = (submission.resepsi_info || "").split("·").map((s) => s.trim());
  const legacyAccounts = parseLegacyBankText(
    submission.extra_notes,
    submission.client_label
  );

  const invitationData: InvitationData = {
    coupleTitle: submission.client_label,
    monogram: initials || "",
    guestName: resolvedGuestName,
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
    // Always preserve server-resolved live slug, wishes, & private guest name
    invitationSlug: slug,
    initialWishes: savedWishes.map((w) => ({
      id: w.id,
      name: w.name,
      attendance: w.attendance,
      guests: w.guests,
      eventChoice: w.event_choice ?? null,
      message: w.message,
      createdAt: w.created_at,
    })),
    ...(isPrivate ? { guestName: resolvedGuestName } : {}),
  };

  const guestTier = submission.guest_system_tier ?? "default";
  let resolvedQrPass: PublicResolvedGuestPass | null = null;
  if (guestTier !== "default") {
    const normalizedGuests = ensureGuestTicketFields(submission.guests ?? []);
    const gidParam = typeof sp.gid === "string" ? sp.gid.trim() : "";
    const toParam = typeof sp.to === "string" ? sp.to.trim() : "";
    const matched =
      (accessToken
        ? normalizedGuests.find((g) => g.access_token === accessToken)
        : null) ||
      (gidParam ? normalizedGuests.find((g) => g.id === gidParam) : null) ||
      (toParam
        ? normalizedGuests.find(
            (g) => g.name.trim().toLowerCase() === toParam.toLowerCase()
          )
        : null);

    if (matched) {
      resolvedQrPass = {
        name: matched.name,
        qrCode: matched.qrCode || matched.id,
        category: matched.category,
        tableNumber: matched.tableNumber,
      };
    } else if (toParam && !isPrivate) {
      resolvedQrPass = {
        name: toParam,
        qrCode: makeTicketCodeFromSeed(
          `adhoc-${submission.client_label}-${toParam}`
        ),
        category: "Reguler",
      };
    }
  }

  return (
    <>
      <InvitationRenderer
        templateSlug={product?.slug}
        productId={submission.product_id}
        productName={product?.nama ?? submission.product_name}
        data={invitationData}
      />
      {guestTier !== "default" && resolvedQrPass && (
        <InvitationQrPassFloating
          coupleLabel={submission.client_label}
          tier={guestTier}
          resolvedGuest={resolvedQrPass}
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
      <ClientInvitationContent
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}
