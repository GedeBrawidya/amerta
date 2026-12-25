import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuestTicketPassClient } from "@/components/public/GuestTicketPassClient";
import { getClientSubmissionByTicketEventCode } from "@/lib/db/repository";
import {
  ensureGuestTicketFields,
  sanitizeGuestForOperator,
} from "@/lib/guest-ticket";

export const metadata: Metadata = {
  title: "E-Ticket QR Undangan — Elve",
  robots: { index: false, follow: false },
};

async function GuestTicketPassContent({
  params,
}: {
  params: Promise<{ token: string; guestId: string }>;
}) {
  const { token, guestId } = await params;
  const submission = await getClientSubmissionByTicketEventCode(token);
  if (!submission) {
    notFound();
  }

  const decodedId = decodeURIComponent(guestId);
  const guests = ensureGuestTicketFields(submission.guests ?? []);
  const guest =
    guests.find(
      (g) =>
        g.id === decodedId ||
        (g.qrCode && g.qrCode.toUpperCase() === decodedId.toUpperCase())
    ) ?? null;

  if (!guest) {
    notFound();
  }

  let invPath = "/";
  if (submission.client_slug) {
    if (submission.is_private_link && guest.access_token) {
      invPath = `/${submission.client_slug}?p=${encodeURIComponent(
        guest.access_token
      )}&gid=${encodeURIComponent(guest.id)}`;
    } else {
      invPath = `/${submission.client_slug}?to=${encodeURIComponent(
        guest.name
      )}&gid=${encodeURIComponent(guest.id)}`;
    }
  }

  const safeGuest = {
    ...sanitizeGuestForOperator(guest),
    phone: "",
  };

  return (
    <GuestTicketPassClient
      coupleLabel={submission.client_label}
      eventInfo={submission.resepsi_info || submission.akad_info || ""}
      invitationHref={invPath}
      tier={submission.guest_system_tier ?? "qr-checkin"}
      guest={safeGuest}
    />
  );
}

export default function GuestTicketPassPage(props: {
  params: Promise<{ token: string; guestId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#092119] text-sm text-[#E7DCCC]">
          Memuat E-Ticket QR...
        </div>
      }
    >
      <GuestTicketPassContent params={props.params} />
    </Suspense>
  );
}
