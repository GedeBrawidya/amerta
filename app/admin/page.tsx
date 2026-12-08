import { Suspense } from "react";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import { requireAdminSession } from "@/lib/auth/session";
import { selectFeaturedCatalog } from "@/lib/catalog-logic";
import { isDatabaseConfigured } from "@/lib/db/client";
import {
  getAdminLogs,
  getAnalyticsSummary,
  getRawDataBundle,
} from "@/lib/db/repository";

async function AdminContent() {
  const session = await requireAdminSession();
  const [bundle, logs, analytics] = await Promise.all([
    getRawDataBundle(),
    getAdminLogs(20),
    getAnalyticsSummary(),
  ]);

  const featured = selectFeaturedCatalog(bundle.products, new Date());

  return (
    <AdminDashboardShell
      session={session}
      settings={bundle.settings}
      products={bundle.products}
      featured={featured}
      reviews={bundle.reviews}
      faqs={bundle.faqs}
      logs={logs}
      analytics={analytics}
      storageMode={isDatabaseConfigured() ? "Postgres (Drizzle)" : "Local JSON"}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface-soft text-deep">
          Memuat Dashboard Admin...
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
