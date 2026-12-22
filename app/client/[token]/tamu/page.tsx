import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClientGuestManager } from "@/components/public/ClientGuestManager";
import {
  getClientSubmissionByToken,
  getRawDataBundle,
} from "@/lib/db/repository";

export const metadata: Metadata = {
  title: "Kelola Tamu & Share WA — Amerta",
  robots: { index: false, follow: false },
};

async function ClientGuestContent({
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

  const product = bundle.products.find((p) => p.id === submission.product_id);

  return (
    <ClientGuestManager
      submission={submission}
      templateSlug={product?.slug ?? "kraton-storybook"}
    />
  );
}

export default function ClientGuestPage(props: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-muted">
          Memuat daftar tamu...
        </div>
      }
    >
      <ClientGuestContent params={props.params} />
    </Suspense>
  );
}
