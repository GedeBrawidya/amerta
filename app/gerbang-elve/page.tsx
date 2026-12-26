import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getAdminSession } from "@/lib/auth/session";
import { BRAND_LOGOS, BRAND_NAME } from "@/lib/brand";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { isSupabaseConfigured } from "@/lib/db/supabase-server";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>;
}) {
  const [params, bundle, session] = await Promise.all([
    searchParams,
    getPublicSiteBundle(),
    getAdminSession(),
  ]);

  const isExpired = params.expired === "1";
  if (session && !isExpired) {
    redirect("/gerbang-elve/panel");
  }

  const heroImageUrl =
    bundle.settings.hero_poster_url?.trim() || "/images/hero-amerta.jpg";
  return (
    <AdminLoginClient
      brandName={BRAND_NAME}
      tagline={bundle.settings.tagline?.trim() || ""}
      heroImageUrl={heroImageUrl}
      logoUrl={BRAND_LOGOS.darkTransparent}
      expired={isExpired}
      supabaseConfigured={isSupabaseConfigured()}
      isDev={process.env.NODE_ENV !== "production"}
    />
  );
}

export default function AdminLoginPage(
  props: PageProps<"/gerbang-elve">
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
