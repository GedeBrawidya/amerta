import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getAdminSession } from "@/lib/auth/session";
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
    redirect("/gerbang-amerta/panel");
  }

  const heroImageUrl =
    bundle.settings.hero_poster_url?.trim() || "/images/hero-amerta.jpg";
  const logoUrl =
    bundle.settings.footer_logo_url?.trim() ||
    bundle.settings.logo_url?.trim() ||
    null;

  return (
    <AdminLoginClient
      brandName={bundle.settings.brand_name?.trim() || "Amerta"}
      tagline={bundle.settings.tagline?.trim() || ""}
      heroImageUrl={heroImageUrl}
      logoUrl={logoUrl}
      expired={isExpired}
      supabaseConfigured={isSupabaseConfigured()}
      isDev={process.env.NODE_ENV !== "production"}
    />
  );
}

export default function AdminLoginPage(
  props: PageProps<"/gerbang-amerta">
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
