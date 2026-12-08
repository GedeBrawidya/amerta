import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LiveDemoClient } from "@/components/public/LiveDemoClient";
import { getProductBySlug, getPublicSiteBundle } from "@/lib/db/repository";

export async function generateStaticParams() {
  const { products } = await getPublicSiteBundle();
  return products.map((p) => ({ slug: p.slug }));
}

async function DemoContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, bundle] = await Promise.all([
    getProductBySlug(slug),
    getPublicSiteBundle(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <LiveDemoClient
      product={product}
      settings={bundle.settings}
      referenceTime={bundle.referenceTime}
    />
  );
}

export default function DemoPage(props: PageProps<"/demo/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-midnight text-ice">
          Memuat pratinjau undangan...
        </div>
      }
    >
      <DemoContent params={props.params} />
    </Suspense>
  );
}
