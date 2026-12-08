import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ClientPortalForm } from "@/components/public/ClientPortalForm";
import {
  getClientSubmissionByToken,
  getRawDataBundle,
} from "@/lib/db/repository";

export const metadata: Metadata = {
  title: "Portal Pengisian Data Undangan",
  robots: { index: false, follow: false },
};

async function ClientPortalContent({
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

  const product =
    bundle.products.find((p) => p.id === submission.product_id) ?? null;

  return (
    <div className="min-h-screen bg-paper">
      <ClientPortalForm submission={submission} product={product} />
    </div>
  );
}

export default function ClientPortalPage(props: PageProps<"/client/[token]">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-ink-muted">
          Memuat portal pengisian data...
        </div>
      }
    >
      <ClientPortalContent params={props.params} />
    </Suspense>
  );
}
