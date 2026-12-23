import type { Metadata } from "next";
import { GuestSystemWorkspace } from "@/components/public/GuestSystemWorkspace";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { buildDemoGuestSubmission } from "@/lib/guestbook-demo-data";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Live Demo Paket Dashboard Tamu Pro",
  description:
    "Coba langsung sistem Dashboard Tamu Pro Elve: hingga 1.000 tamu, tag VIP & nomor meja, import Excel, multi-operator WO, dan layar sapaan TV otomatis.",
};

export default async function DashboardTamuProDemoPage() {
  const { settings } = await getPublicSiteBundle();
  const submission = buildDemoGuestSubmission("dashboard-pro");
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Elve, saya sudah mencoba Live Demo *Paket Dashboard Tamu Pro* (Rp550rb/acara) dan ingin berkonsultasi / memesan."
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
