import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OperatorScannerClient } from "@/components/public/OperatorScannerClient";
import { getClientSubmissionByToken } from "@/lib/db/repository";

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
  const submission = await getClientSubmissionByToken(token);
  if (!submission) {
    notFound();
  }

  return (
    <OperatorScannerClient
      token={submission.token}
      clientLabel={submission.client_label}
      tier={submission.guest_system_tier ?? "qr-checkin"}
      initialGuests={submission.guests ?? []}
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
