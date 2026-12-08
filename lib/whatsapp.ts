import { getEffectivePrice } from "./catalog-logic";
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
  if (!digits) return "6281234567890";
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
      "Halo Amerta, aku tertarik membuat undangan pernikahan."
  );
}

export function getProductWhatsAppUrl(
  settings: SiteSettings,
  product: Product,
  now?: Date | string | number
): string {
  const price = formatRupiahNumber(getEffectivePrice(product, now));
  const template =
    settings.wa_template_product ||
    "Halo Amerta, aku mau pesan desain *[nama desain]* (Rp *[harga]*).";

  const message = template
    .replace(/\[nama desain\]/gi, product.nama)
    .replace(/\[harga\]/gi, price);

  return buildWhatsAppUrl(settings.whatsapp_number, message);
}
