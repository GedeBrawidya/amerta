import { Suspense } from "react";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import { requireAdminSession } from "@/lib/auth/session";
import { selectFeaturedCatalog } from "@/lib/catalog-logic";
import { isDatabaseConfigured } from "@/lib/db/client";
import {
  getAdminLogs,
  getAdminStoreSnapshot,
  getAnalyticsSummary,
  getRawDataBundle,
} from "@/lib/db/repository";

import {
  DEFAULT_FAQS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_SITE_SETTINGS,
} from "@/lib/db/seed-data";
import { PRODUCT_STYLES } from "@/lib/types";

const ADMIN_QUERY_TIMEOUT_MS = 10_000;

async function timed<T>(label: string, promise: Promise<T>, fallback: T): Promise<T> {
  const start = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out after ${ADMIN_QUERY_TIMEOUT_MS}ms`)),
          ADMIN_QUERY_TIMEOUT_MS
        );
      }),
    ]);
    console.log(`[amerta/admin] ${label} ok in ${Date.now() - start}ms`);
    return result;
  } catch (err) {
    console.warn(
      `[amerta/admin] ${label} failed after ${Date.now() - start}ms:`,
      err instanceof Error ? err.message : String(err)
    );
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function timedWithError<T>(
  label: string,
  promise: Promise<T>,
  fallback: T
): Promise<{ data: T; error: string | null }> {
  const start = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out after ${ADMIN_QUERY_TIMEOUT_MS}ms`)),
          ADMIN_QUERY_TIMEOUT_MS
        );
      }),
    ]);
    console.log(`[amerta/admin] ${label} ok in ${Date.now() - start}ms`);
    return { data: result, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(
      `[amerta/admin] ${label} failed after ${Date.now() - start}ms:`,
      message
    );
    return { data: fallback, error: message };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function AdminContent() {
  const session = await requireAdminSession();
  const now = new Date();
  const [bundle, logs, analytics, storeSnapshot] = await Promise.all([
    timed("getRawDataBundle", getRawDataBundle(), {
      settings: structuredClone(DEFAULT_SITE_SETTINGS),
      products: structuredClone(DEFAULT_PRODUCTS),
      catalogStyles: PRODUCT_STYLES.map((s) => ({ ...s })),
      demoMusicTracks: [],
      promoCoupons: [],
      reviews: structuredClone(DEFAULT_REVIEWS),
      faqs: structuredClone(DEFAULT_FAQS),
    }),
    timed("getAdminLogs", getAdminLogs(20), []),
    timed("getAnalyticsSummary", getAnalyticsSummary(), {
      wa_clicks: 0,
      detail_clicks: 0,
      demo_clicks: 0,
      filter_uses: 0,
      top_products: [],
    }),
    timedWithError("getAdminStoreSnapshot", getAdminStoreSnapshot(), {
      clientSubmissions: [],
      portfolios: [],
    }),
  ]);

  const featured = selectFeaturedCatalog(bundle.products, now);

  return (
    <AdminDashboardShell
      session={session}
      settings={bundle.settings}
      products={bundle.products}
      catalogStyles={bundle.catalogStyles}
      demoMusicTracks={bundle.demoMusicTracks}
      promoCoupons={bundle.promoCoupons}
      featured={featured}
      reviews={bundle.reviews}
      faqs={bundle.faqs}
      logs={logs}
      analytics={analytics}
      clientSubmissions={storeSnapshot.data.clientSubmissions}
      clientSubmissionsError={storeSnapshot.error}
      portfolios={storeSnapshot.data.portfolios}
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
