import type { Metadata } from "next";
import { GuestSystemWorkspace } from "@/components/public/GuestSystemWorkspace";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { buildDemoGuestSubmission } from "@/lib/guestbook-demo-data";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Live Demo Paket Dashboard Tamu Pro",
  description:
    "Coba langsung sistem Dashboard Tamu Pro Elve: hingga 1.000 tamu, tag VIP & nomor meja, import Excel, multi-operator WO, dan layar sapaan TV otomatis.",
  alternates: {
    canonical: "/demo/dashboard-tamu-pro",
  },
  openGraph: {
    title: "Live Demo Paket Dashboard Tamu Pro | Elve",
    description:
      "Coba langsung sistem Dashboard Tamu Pro Elve: hingga 1.000 tamu, tag VIP & nomor meja, import Excel, multi-operator WO, dan layar sapaan TV otomatis.",
    url: "/demo/dashboard-tamu-pro",
    type: "website",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
    title: "Live Demo Paket Dashboard Tamu Pro | Elve",
    description:
      "Coba langsung sistem Dashboard Tamu Pro Elve: hingga 1.000 tamu, tag VIP & nomor meja, import Excel, multi-operator WO, dan layar sapaan TV otomatis.",
  },
};

export default async function DashboardTamuProDemoPage() {
  const { settings } = await getPublicSiteBundle();
  const submission = buildDemoGuestSubmission("dashboard-pro");
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Tim Elve, saya sudah mencoba Live Demo *Paket Dashboard Tamu Pro* (*Rp550rb/acara*) dan ingin berkonsultasi untuk pemesanan acara kami. Mohon informasi langkah selanjutnya. Terima kasih."
  );

  return (
    <GuestSystemWorkspace
      mode="demo"
      tier="dashboard-pro"
      submission={submission}
      whatsappOrderUrl={waUrl}
    />
  );
}
