import { Suspense } from "react";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const [params, bundle] = await Promise.all([
    searchParams,
    getPublicSiteBundle(),
  ]);

  return (
    <AdminLoginClient
      brandName={bundle.settings.brand_name}
      expired={params.expired === "1"}
      supabaseConfigured={isSupabaseConfigured()}
      isDev={process.env.NODE_ENV !== "production"}
    />
  );
}

export default function AdminLoginPage(
  props: PageProps<"/gerbang-amerta-9x4k">
) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-midnight text-ice">
          Memuat halaman masuk...
        </div>
      }
    >
      <LoginContent searchParams={props.searchParams} />
    </Suspense>
  );
}
