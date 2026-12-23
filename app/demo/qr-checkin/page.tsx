import type { Metadata } from "next";
import { GuestSystemWorkspace } from "@/components/public/GuestSystemWorkspace";
import { getPublicSiteBundle } from "@/lib/db/repository";
import { buildDemoGuestSubmission } from "@/lib/guestbook-demo-data";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Live Demo Paket QR Check-In Tamu",
  description:
    "Coba langsung sistem QR Check-In tamu pernikahan digital Elve: generate QR otomatis, scan kamera HP, buku tamu real-time, dan export laporan Excel.",
};

export default async function QrCheckInDemoPage() {
  const { settings } = await getPublicSiteBundle();
  const submission = buildDemoGuestSubmission("qr-checkin");
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp_number,
    "Halo Elve, saya sudah mencoba Live Demo *Paket QR Check-In* (Rp250rb/acara) dan ingin memesan untuk acara kami."
  );

  return (
    <GuestSystemWorkspace
      mode="demo"
      tier="qr-checkin"
      submission={submission}
      whatsappOrderUrl={waUrl}
    />
  );
}
