import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuestTicketPassClient } from "@/components/public/GuestTicketPassClient";
import { getClientSubmissionByToken } from "@/lib/db/repository";
import { ensureGuestTicketFields } from "@/lib/guest-ticket";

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
  const submission = await getClientSubmissionByToken(token);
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

  const invPath = submission.client_slug
    ? `/${submission.client_slug}?to=${encodeURIComponent(
        guest.name
      )}&gid=${encodeURIComponent(guest.id)}`
    : `/client/${submission.token}`;

  return (
    <GuestTicketPassClient
      coupleLabel={submission.client_label}
      eventInfo={submission.resepsi_info || submission.akad_info || ""}
      invitationHref={invPath}
      tier={submission.guest_system_tier ?? "qr-checkin"}
      guest={guest}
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
