"use client";

import {
  Check,
  Copy,
  Loader2,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface DeviceApprovalGateProps {
  slug: string;
  coupleTitle: string;
  guestName: string;
  accessToken: string;
  ownerWhatsappNumber?: string;
  allowAccessRequests: boolean;
  initialRequestCode?: string | null;
  initialDeviceId?: string | null;
}

const LOCAL_DEVICE_KEY_PREFIX = "amerta_device_id_";

export function DeviceApprovalGate({
  slug,
  coupleTitle,
  guestName,
  accessToken,
  ownerWhatsappNumber,
  allowAccessRequests,
  initialRequestCode,
  initialDeviceId,
}: DeviceApprovalGateProps) {
  const router = useRouter();
  const [status, setStatus] = useState<
    "verifying" | "pending" | "approved" | "rejected" | "expired" | "disabled"
  >(allowAccessRequests ? (initialRequestCode ? "pending" : "verifying") : "disabled");
  const [requestCode, setRequestCode] = useState<string>(
    initialRequestCode ?? ""
  );
  const [copied, setCopied] = useState(false);

  // Bind/check device on mount using localStorage + HttpOnly cookie
  useEffect(() => {
    if (!allowAccessRequests) return;
    if (initialRequestCode) {
      if (initialDeviceId) {
        try {
          window.localStorage.setItem(
            `${LOCAL_DEVICE_KEY_PREFIX}${slug}`,
            initialDeviceId
          );
        } catch {
          // ignore storage errors
        }
      }
      return;
    }

    let cancelled = false;
    let storedDeviceId = initialDeviceId ?? "";
    try {
      const fromStorage = window.localStorage.getItem(
        `${LOCAL_DEVICE_KEY_PREFIX}${slug}`
      );
      if (fromStorage) storedDeviceId = fromStorage;
    } catch {
      // ignore storage errors
    }

    void fetch(`/api/invitation/${encodeURIComponent(slug)}/verify-access`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        p: accessToken,
        deviceId: storedDeviceId || undefined,
      }),
    })
      .then((res) => res.json())
      .then(
        (json: {
          ok?: boolean;
          status?: string;
          deviceId?: string;
          requestCode?: string;
        }) => {
          if (cancelled) return;
          if (json.deviceId) {
            try {
              window.localStorage.setItem(
                `${LOCAL_DEVICE_KEY_PREFIX}${slug}`,
                json.deviceId
              );
            } catch {
              // ignore
            }
          }
          if (json.ok && json.status === "allowed") {
            setStatus("approved");
            router.refresh();
            return;
          }
          if (json.status === "requests_disabled") {
            setStatus("disabled");
            return;
          }
          if (json.requestCode) {
            setRequestCode(json.requestCode);
            setStatus("pending");
          }
        }
      )
      .catch(() => {
        if (!cancelled) setStatus("pending");
      });

    return () => {
      cancelled = true;
    };
  }, [slug, accessToken, allowAccessRequests, initialDeviceId, initialRequestCode, router]);

  // Poll approval status while pending
  useEffect(() => {
    if (status !== "pending" || !requestCode) return;
    let active = true;

    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(
          `/api/invitation/${encodeURIComponent(
            slug
          )}/access-status?code=${encodeURIComponent(
            requestCode
          )}&p=${encodeURIComponent(accessToken)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          status?: string;
        };
        if (!active) return;
        if (json.status === "approved") {
          setStatus("approved");
          window.clearInterval(timer);
          router.refresh();
        } else if (json.status === "rejected") {
          setStatus("rejected");
          window.clearInterval(timer);
        } else if (json.status === "expired") {
          setStatus("expired");
          window.clearInterval(timer);
        }
      } catch {
        // ignore transient network errors
      }
    }, 3000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [status, requestCode, slug, accessToken, router]);

  const handleCopyCode = async () => {
    if (!requestCode) return;
    await navigator.clipboard.writeText(requestCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const waHref =
    ownerWhatsappNumber && requestCode
      ? buildWhatsAppUrl(
          ownerWhatsappNumber,
          `Halo, saya *${guestName}* ingin meminta izin membuka undangan *${coupleTitle}* di perangkat baru.\n\nKode Permintaan: *${requestCode}*`
        )
      : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#111915] px-6 py-16 text-center text-[#F5EFE6]">
      <section className="w-full max-w-md rounded-3xl border border-[#E7DCCC]/20 bg-[#17231E] px-7 py-10 shadow-2xl">
        {status === "approved" ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-semibold text-[#FAF6EE]">
              Izin Disetujui
            </h1>
            <p className="mt-2 text-sm text-[#DDD2C1]">
              Membuka undangan untuk {guestName}...
            </p>
          </>
        ) : status === "disabled" ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-semibold text-[#FAF6EE]">
              Akses Perangkat Dibatasi
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#DDD2C1]">
              Link pribadi untuk <strong>{guestName}</strong> sudah terikat ke
              perangkat pertama dan pemilik undangan sedang menonaktifkan
              permintaan akses perangkat baru.
            </p>
          </>
        ) : status === "rejected" || status === "expired" ? (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/20 text-rose-300">
              <XCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-semibold text-[#FAF6EE]">
              {status === "rejected"
                ? "Permintaan Akses Ditolak"
                : "Kode Permintaan Kedaluwarsa"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#DDD2C1]">
              {status === "rejected"
                ? "Pemilik undangan tidak menyetujui akses dari perangkat ini. Silakan hubungi mempelai secara langsung."
                : "Kode permintaan sudah melewati masa berlaku. Muat ulang halaman untuk membuat kode baru."}
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E7DCCC]/25 bg-[#E7DCCC]/10 text-[#E7DCCC]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.26em] text-[#C8B89A]">
              Perangkat Berbeda Terdeteksi
            </p>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-[#FAF6EE]">
              Minta Izin Membuka Undangan
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#DDD2C1]">
              Link pribadi milik <strong>{guestName}</strong> sudah pernah
              dibuka di perangkat lain. Kirimkan kode di bawah kepada pemilik
              undangan agar perangkat ini diizinkan.
            </p>

            <div className="mt-6 rounded-2xl border border-[#E7DCCC]/25 bg-[#111915]/80 p-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#C8B89A]">
                Kode Permintaan
              </p>
              {requestCode ? (
                <div className="mt-2 flex items-center justify-center gap-3">
                  <span className="font-mono text-3xl font-bold tracking-[0.25em] text-[#FAF6EE]">
                    {requestCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="rounded-lg border border-[#E7DCCC]/25 p-2 text-[#E7DCCC] transition hover:bg-[#E7DCCC]/10"
                    title="Salin kode"
                  >
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex items-center justify-center gap-2 text-xs text-[#C8B89A]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyiapkan kode permintaan...
                </div>
              )}
            </div>

            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E7DCCC] px-5 py-3 text-sm font-semibold text-[#111915] transition hover:bg-[#F5EFE6]"
              >
                <MessageCircle className="h-4 w-4" />
                Kirim Kode Lewat WhatsApp
              </a>
            )}

            <p className="mt-5 inline-flex items-center gap-2 text-xs text-[#C8B89A]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Menunggu persetujuan — halaman terbuka otomatis setelah diizinkan.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
