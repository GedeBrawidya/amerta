import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WelcomeDisplayClient } from "@/components/public/WelcomeDisplayClient";
import { getClientSubmissionByOperatorKey } from "@/lib/db/repository";
import { deriveOperatorAccessKey } from "@/lib/guest-ticket";

export const metadata: Metadata = {
  title: "Layar Sapaan Tamu — Elve",
  robots: { index: false, follow: false },
};

async function WelcomeDisplayContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const submission = await getClientSubmissionByOperatorKey(token);
  if (!submission) {
    notFound();
  }

  const firstPhoto =
    typeof submission.photos?.[0]?.url === "string" &&
    submission.photos[0].url.trim()
      ? submission.photos[0].url
      : "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg";

  const operatorKey = deriveOperatorAccessKey(submission.id, submission.token);

  // Start in Idle (couple photo + name); display guest for 10s when a new check-in arrives
  return (
    <WelcomeDisplayClient
      token={operatorKey}
      clientLabel={submission.client_label}
      initialGuest={null}
      initialCheckinAt={submission.last_checkin_at ?? null}
      defaultPhotoUrl={firstPhoto}
    />
  );
}

export default function WelcomeDisplayPage(props: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#092119] text-sm text-[#E7DCCC]">
          Menyiapkan layar sapaan...
        </div>
      }
    >
      <WelcomeDisplayContent params={props.params} />
    </Suspense>
  );
}
