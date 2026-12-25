import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OperatorScannerClient } from "@/components/public/OperatorScannerClient";
import { getClientSubmissionByOperatorKey } from "@/lib/db/repository";
import {
  deriveOperatorAccessKey,
  sanitizeGuestForOperator,
} from "@/lib/guest-ticket";

export const metadata: Metadata = {
  title: "Scanner Penerima Tamu — Elve",
  robots: { index: false, follow: false },
};

async function OperatorScannerContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const submission = await getClientSubmissionByOperatorKey(token);
  if (!submission) {
    notFound();
  }

  const operatorKey = deriveOperatorAccessKey(submission.id, submission.token);
  const safeGuests = (submission.guests ?? []).map((g) => ({
    ...sanitizeGuestForOperator(g),
    phone: "",
  }));

  return (
    <OperatorScannerClient
      token={operatorKey}
      clientLabel={submission.client_label}
      tier={submission.guest_system_tier ?? "qr-checkin"}
      initialGuests={safeGuests}
    />
  );
}

export default function OperatorScannerPage(props: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#092119] text-sm text-[#E7DCCC]">
          Memuat scanner penerima tamu...
        </div>
      }
    >
      <OperatorScannerContent params={props.params} />
    </Suspense>
  );
}
