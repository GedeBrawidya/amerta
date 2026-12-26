import { getEffectivePrice, getPackageTierLabel } from "./catalog-logic";
import type { Product, SiteSettings } from "./types";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/\s+/g, "");
}

export function formatRupiahNumber(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "6285190044083";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phoneNumber);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function getGeneralWhatsAppUrl(settings: SiteSettings): string {
  return buildWhatsAppUrl(
    settings.whatsapp_number,
    settings.wa_template_general ||
      "Halo Tim Elve, saya ingin berkonsultasi mengenai pembuatan undangan pernikahan digital. Mohon informasi pilihan paket dan katalognya. Terima kasih."
  );
}

export function getProductWhatsAppUrl(
  settings: SiteSettings,
  product: Product,
  now?: Date | string | number
): string {
  const price = formatRupiahNumber(getEffectivePrice(product, now));
  const tier = getPackageTierLabel(product.gaya);
  const template =
    settings.wa_template_product ||
    "Halo Tim Elve, saya tertarik memesan undangan pernikahan digital desain *[nama desain]* (*Rp[harga]*). Mohon informasi langkah pemesanan selanjutnya. Terima kasih.";

  const message = template
    .replace(/\[nama desain\]/gi, product.nama)
    .replace(/\[paket\]/gi, tier)
    .replace(/\[harga\]/gi, price);

  return buildWhatsAppUrl(settings.whatsapp_number, message);
}
