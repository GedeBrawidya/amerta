import type {
  GiftAccount,
  GiftShippingAddress,
  InvitationData,
} from "./invitation-types";

export function parseLegacyBankText(
  text: string | undefined,
  fallbackHolder: string
): GiftAccount[] {
  const cleaned = (text ?? "").trim();
  if (!cleaned || cleaned === "Bank · No. Rekening · a.n. Nama") {
    return [];
  }

  // Split multiple accounts separated by newline if any
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line) => {
    const parts = line.split("·").map((p) => p.trim());
    if (parts.length >= 2) {
      return {
        bankName: parts[0] || "Rekening",
        accountNumber: parts[1] || line,
        accountHolder:
          parts[2]?.replace(/^a\.n\.?\s*/i, "").trim() || fallbackHolder,
      };
    }

    // Try matching "Bank : 123456 a.n. Nama" or "Bank: 123456 ats nama Nama"
    const colonMatch = line.match(
      /^([^:]+):\s*([0-9\s-]+)(?:\s*(?:a\.?n\.?|atas\s+nama|ats\s+nama)\s*(.+))?$/i
    );
    if (colonMatch) {
      return {
        bankName: colonMatch[1].trim(),
        accountNumber: colonMatch[2].replace(/\s+/g, "").trim(),
        accountHolder: colonMatch[3]?.trim() || fallbackHolder,
      };
    }

    return {
      bankName: "Rekening",
      accountNumber: line,
      accountHolder: fallbackHolder,
    };
  });
}

export function resolveGiftAccounts(
  data: Partial<Pick<InvitationData, "giftAccounts" | "bankAccountText">> | undefined,
  fallbackAccounts: GiftAccount[],
  fallbackHolder: string
): GiftAccount[] {
  const structured = (data?.giftAccounts ?? []).filter(
    (acc) => acc.bankName.trim() || acc.accountNumber.trim() || acc.accountHolder.trim()
  );
  if (structured.length > 0) {
    return structured.map((acc) => ({
      bankName: acc.bankName.trim() || "Rekening",
      accountNumber: acc.accountNumber.trim(),
      accountHolder: acc.accountHolder.trim() || fallbackHolder,
    }));
  }

  const legacy = parseLegacyBankText(data?.bankAccountText, fallbackHolder);
  if (legacy.length > 0) {
    return legacy;
  }

  return fallbackAccounts;
}

export function resolveGiftShipping(
  data: Partial<Pick<InvitationData, "giftShipping">> | undefined,
  fallback?: GiftShippingAddress
): GiftShippingAddress | null {
  const shipping = data?.giftShipping;
  if (shipping && (shipping.address.trim() || shipping.recipientName.trim())) {
    return {
      recipientName: shipping.recipientName.trim(),
      phone: shipping.phone?.trim() || undefined,
      address: shipping.address.trim(),
    };
  }
  return fallback ?? null;
}

export function normalizeWaDigits(raw: string | undefined): string {
  const digits = (raw ?? "").replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits;
}

export function buildGiftConfirmWaUrl(
  waNumber: string | undefined,
  coupleTitle: string,
  detailNote?: string
): string | null {
  const digits = normalizeWaDigits(waNumber);
  if (!digits || digits.length < 8) return null;
  const suffix = detailNote ? ` (${detailNote})` : "";
  const message = `Halo ${coupleTitle}, saya ingin mengonfirmasi pengiriman tanda kasih/kado pernikahan${suffix}. Terima kasih.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatBankAccountLegacyText(
  accounts: GiftAccount[]
): string {
  const valid = accounts.filter(
    (acc) => acc.bankName.trim() || acc.accountNumber.trim()
  );
  if (valid.length === 0) return "";
  return valid
    .map((acc) => {
      const parts = [
        acc.bankName.trim() || "Bank",
        acc.accountNumber.trim(),
        acc.accountHolder.trim() ? `a.n. ${acc.accountHolder.trim()}` : "",
      ].filter(Boolean);
      return parts.join(" · ");
    })
    .join("\n");
}
