import { Suspense } from "react";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import { requireAdminSession } from "@/lib/auth/session";
import { selectFeaturedCatalog } from "@/lib/catalog-logic";
import { isDatabaseConfigured } from "@/lib/db/client";
import {
  getAdminLogs,
  getAnalyticsSummary,
  getClientSubmissions,
  getPortfolioItems,
  getRawDataBundle,
} from "@/lib/db/repository";

async function AdminContent() {
  const session = await requireAdminSession();
  const now = new Date();
  const [bundle, logs, analytics, clientSubmissions, portfolios] = await Promise.all([
    getRawDataBundle(),
    getAdminLogs(20),
    getAnalyticsSummary(),
    getClientSubmissions(),
    getPortfolioItems(),
  ]);

  const featured = selectFeaturedCatalog(bundle.products, now);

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
      clientSubmissions={clientSubmissions}
      portfolios={portfolios}
      referenceTime={now.toISOString()}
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
