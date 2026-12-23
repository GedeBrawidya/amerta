"use client";

import {
  ArrowLeft,
  Check,
  Contact,
  Copy,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { saveClientGuestsAction } from "@/app/client/[token]/actions";
import type { ClientGuestItem, ClientSubmission } from "@/lib/types";
import { GuestSystemWorkspace } from "./GuestSystemWorkspace";

interface ClientGuestManagerProps {
  submission: ClientSubmission;
  templateSlug: string;
}

function getTheme(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("balinese") || s.includes("bali")) {
    return {
      pageBg: "bg-[#FAF8F5] text-[#2C241E]",
      card: "border-[#E5DDD0] bg-white text-[#2C241E]",
      accentText: "text-[#6E4F32]",
      btn: "bg-[#4A1F23] hover:bg-[#5F282D] text-[#FAF5EC]",
      badge: "bg-[#FAF5EC] text-[#6E4F32] border-[#E5DDD0]",
    };
  }
  if (s.includes("kraton") || s.includes("jawa")) {
    return {
      pageBg: "bg-[#FAF6EE] text-[#1E2A22]",
      card: "border-[#D9C5A0] bg-white text-[#1E2A22]",
      accentText: "text-[#5C4024]",
      btn: "bg-[#1B3B2B] hover:bg-[#244E39] text-[#FAF6EE]",
      badge: "bg-[#FAF6EE] text-[#5C4024] border-[#D9C5A0]",
    };
  }
  return {
    pageBg: "bg-paper text-midnight",
    card: "border-hairline bg-white text-midnight",
    accentText: "text-[#1C4D3C]",
    btn: "bg-[#1C4D3C] hover:bg-[#092119] text-[#E7DCCC]",
    badge: "bg-[#EFE8DC] text-[#1C4D3C] border-[#DDD2C1]",
  };
}

const PAGE_SIZE = 25;

export function ClientGuestManager({
  submission,
  templateSlug,
}: ClientGuestManagerProps) {
  const activeTier = submission.guest_system_tier ?? "default";
  if (activeTier === "qr-checkin" || activeTier === "dashboard-pro") {
    return (
      <GuestSystemWorkspace
        mode="client"
        tier={activeTier}
        submission={submission}
        templateSlug={templateSlug}
      />
    );
  }

  return (
    <DefaultClientGuestList
      submission={submission}
      templateSlug={templateSlug}
    />
  );
}

function DefaultClientGuestList({
  submission,
  templateSlug,
}: ClientGuestManagerProps) {
  const theme = useMemo(() => getTheme(templateSlug), [templateSlug]);
  const [guests, setGuests] = useState<ClientGuestItem[]>(
    submission.guests ?? []
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const persistGuests = (next: ClientGuestItem[]) => {
    setGuests(next);
    startTransition(async () => {
      const res = await saveClientGuestsAction(submission.token, next);
      if (res.ok) setStatusMsg("Tersimpan");
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const next: ClientGuestItem[] = [
      {
        id: `gst-${crypto.randomUUID()}`,
        name: cleanName,
        phone: phone.trim(),
        sent: false,
      },
      ...guests,
    ];
    setName("");
    setPhone("");
    setPage(1);
    persistGuests(next);
  };

  const handlePickContacts = async () => {
    const nav = navigator as Navigator & {
      contacts?: {
        select: (
          props: string[],
          opts?: { multiple?: boolean }
        ) => Promise<{ name?: string[]; tel?: string[] }[]>;
      };
    };
    if (!nav.contacts?.select) {
      setStatusMsg(
        "Fitur pilih kontak langsung hanya tersedia di browser HP (Chrome Android). Silakan tambah manual di atas."
      );
      return;
    }
    try {
      const picked = await nav.contacts.select(["name", "tel"], {
        multiple: true,
      });
      if (!picked || picked.length === 0) return;
      const added: ClientGuestItem[] = picked
        .map((c) => ({
          id: `gst-${crypto.randomUUID()}`,
          name: (c.name?.[0] ?? "").trim(),
          phone: (c.tel?.[0] ?? "").replace(/[^\d+]/g, ""),
          sent: false,
        }))
        .filter((c) => c.name);
      if (added.length > 0) {
        persistGuests([...added, ...guests]);
      }
    } catch {
      // user cancelled
    }
  };

  const getGuestUrl = (guestName: string) => {
    const base =
      typeof window !== "undefined" ? window.location.origin : "";
    const path = submission.client_slug
      ? `/${submission.client_slug}`
      : `/client/${submission.token}`;
    return `${base}${path}?to=${encodeURIComponent(guestName)}`;
  };

  const handleCopy = async (item: ClientGuestItem) => {
    await navigator.clipboard.writeText(getGuestUrl(item.name)).catch(() => {});
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((c) => (c === item.id ? null : c)), 2000);
  };

  const handleSendWa = (item: ClientGuestItem) => {
    const url = getGuestUrl(item.name);
    const msg = encodeURIComponent(
      `Kepada Yth. ${item.name},\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan ${submission.client_label}.\n\nBuka undangan digital:\n${url}\n\nTerima kasih atas doa restunya.`
    );
    const digits = item.phone.replace(/\D/g, "");
    const normalized = digits.startsWith("0")
      ? `62${digits.slice(1)}`
      : digits;
    const waUrl = normalized
      ? `https://wa.me/${normalized}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");

    const next = guests.map((g) =>
      g.id === item.id ? { ...g, sent: true } : g
    );
    persistGuests(next);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.name.toLowerCase().includes(q) || g.phone.toLowerCase().includes(q)
    );
  }, [guests, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className={`min-h-screen px-4 py-8 sm:px-6 lg:px-8 ${theme.pageBg}`}>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href={`/client/${submission.token}`}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:underline ${theme.accentText}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Editor Undangan
            </Link>
            <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
              Kelola Tamu &amp; Share WA — {submission.client_label}
            </h1>
            <p className="mt-1 text-xs opacity-75">
              Setiap nama tamu otomatis terhubung ke bagian &ldquo;Kepada Yth.&rdquo; pada undangan.
            </p>
          </div>
          <div
            className={`rounded-2xl border px-4 py-2.5 text-right ${theme.badge}`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider">
              Total Tamu
            </p>
            <p className="font-serif text-2xl font-bold">{guests.length}</p>
          </div>
        </div>

        {/* Add Guest Form */}
        <form
          onSubmit={handleAdd}
          className={`rounded-2xl border p-5 shadow-xs space-y-4 ${theme.card}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Users className="h-4 w-4" /> Tambah Daftar Tamu
            </h2>
            <button
              type="button"
              onClick={handlePickContacts}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${theme.badge}`}
            >
              <Contact className="h-3.5 w-3.5" />
              Ambil dari Kontak HP
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Tamu (Contoh: Bpk. Budi Santoso)"
              className="sm:col-span-5 min-h-[42px] rounded-xl border border-hairline px-3.5 text-sm"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="No. WhatsApp (opsional, 0812...)"
              className="sm:col-span-4 min-h-[42px] rounded-xl border border-hairline px-3.5 text-sm"
            />
            <button
              type="submit"
              disabled={pending}
              className={`sm:col-span-3 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition ${theme.btn}`}
            >
              <Plus className="h-4 w-4" />
              Tambah Tamu
            </button>
          </div>
          {statusMsg && (
            <p className="text-xs opacity-75">{statusMsg}</p>
          )}
        </form>

        {/* Search & List */}
        <div className={`rounded-2xl border p-5 shadow-xs space-y-4 ${theme.card}`}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-40" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari nama atau nomor tamu..."
              className="min-h-[42px] w-full rounded-xl border border-hairline pl-10 pr-4 text-sm"
            />
          </div>

          {paginated.length === 0 ? (
            <p className="py-8 text-center text-xs opacity-60">
              Belum ada tamu yang ditambahkan.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {paginated.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="text-xs opacity-65">
                      {item.phone || "Tanpa nomor WA"}{" "}
                      {item.sent ? "· Sudah dikirim" : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium hover:bg-paper"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Link
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendWa(item)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${theme.btn}`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Kirim WA
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistGuests(guests.filter((g) => g.id !== item.id))
                      }
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-hairline/70 pt-3 text-xs">
              <span>
                Halaman {safePage} dari {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-hairline px-3 py-1 disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-hairline px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
