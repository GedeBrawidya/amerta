"use client";

import {
  CheckCircle2,
  Crown,
  Gift,
  Plus,
  QrCode,
  Search,
  UserCheck,
} from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
  addWalkInGuestAction,
  checkInGuestAction,
  toggleGuestSouvenirAction,
} from "@/app/client/[token]/actions";
import { ensureGuestTicketFields } from "@/lib/guest-ticket";
import type {
  ClientGuestItem,
  GuestCategory,
  GuestSystemTier,
} from "@/lib/types";
import { GuestCameraScanner, playCheckInChime } from "./GuestCameraScanner";

interface OperatorScannerClientProps {
  token: string;
  clientLabel: string;
  tier: GuestSystemTier;
  initialGuests: ClientGuestItem[];
}

export function OperatorScannerClient({
  token,
  clientLabel,
  tier,
  initialGuests,
}: OperatorScannerClientProps) {
  const isPro = tier === "dashboard-pro";
  const [guests, setGuests] = useState<ClientGuestItem[]>(() =>
    ensureGuestTicketFields(initialGuests)
  );
  const [operatorName, setOperatorName] = useState("Meja 1 · WO");
  const [pax, setPax] = useState(2);
  const [claimSouvenir, setClaimSouvenir] = useState(false);
  const [query, setQuery] = useState("");
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInCategory, setWalkInCategory] =
    useState<GuestCategory>("Reguler");
  const [walkInTable, setWalkInTable] = useState("");
  const [lastResult, setLastResult] = useState<{
    ok: boolean;
    status: string;
    message: string;
    guest: ClientGuestItem | null;
  } | null>(null);
  const [pending, startTransition] = useTransition();

  const refreshSnapshot = useCallback(async () => {
    try {
      const res = await fetch(`/api/guestbook/${token}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        guests?: ClientGuestItem[];
      };
      if (json.ok && Array.isArray(json.guests)) {
        setGuests(ensureGuestTicketFields(json.guests));
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshSnapshot();
    }, 4000);
    return () => window.clearInterval(id);
  }, [refreshSnapshot]);

  const handleScanOrSubmit = useCallback(
    (rawCode: string) => {
      const clean = rawCode.trim();
      if (!clean) return;
      startTransition(async () => {
        const res = await checkInGuestAction(token, {
          query: clean,
          paxCheckedIn: pax,
          operatorName,
          claimSouvenir: isPro ? claimSouvenir : false,
        });
        if (!res.ok) {
          playCheckInChime("warn");
        } else {
          playCheckInChime(res.guest?.category === "VIP" ? "vip" : "success");
        }
        setLastResult(res);
        void refreshSnapshot();
      });
    },
    [claimSouvenir, isPro, operatorName, pax, refreshSnapshot, token]
  );

  const checkedCount = guests.filter((g) => g.checkedIn).length;
  const totalPaxIn = guests
    .filter((g) => g.checkedIn)
    .reduce((acc, g) => acc + (g.paxCheckedIn ?? 1), 0);

  const matchingGuests =
    query.trim().length > 0
      ? guests
          .filter(
            (g) =>
              g.name.toLowerCase().includes(query.trim().toLowerCase()) ||
              (g.qrCode ?? "").toLowerCase().includes(query.trim().toLowerCase())
          )
          .slice(0, 6)
      : [];

  return (
    <div className="min-h-screen bg-[#092119] px-4 py-6 text-[#E7DCCC]">
      <div className="mx-auto max-w-xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between rounded-2xl border border-[#A27A41]/35 bg-[#113126] p-4">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#A27A41]">
              <QrCode className="h-3.5 w-3.5" />
              Meja Operator Penerima Tamu
            </p>
            <h1 className="mt-1 font-serif text-xl font-bold text-white">
              {clientLabel}
            </h1>
          </div>
          <div className="text-right">
            <p className="font-serif text-2xl font-bold text-emerald-300 tabular-nums">
              {checkedCount}
              <span className="text-xs font-normal text-[#E7DCCC]/70">
                /{guests.length}
              </span>
            </p>
            <p className="font-mono text-[10px] uppercase text-[#E7DCCC]/70">
              {totalPaxIn} Pax Masuk
            </p>
          </div>
        </div>

        {/* Camera Scanner */}
        <GuestCameraScanner onDetectCode={handleScanOrSubmit} />

        {/* Result Alert Card */}
        {lastResult && (
          <div
            className={`rounded-2xl border p-4 ${
              !lastResult.ok
                ? "border-rose-400/50 bg-rose-950/70 text-rose-100"
                : lastResult.status === "already_checked_in"
                ? "border-amber-400/50 bg-amber-950/70 text-amber-100"
                : "border-emerald-400/50 bg-emerald-950/70 text-emerald-100"
            }`}
          >
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest">
              {!lastResult.ok
                ? "✕ KODE TIDAK DITEMUKAN"
                : lastResult.status === "already_checked_in"
                ? "⚠ TAMU SUDAH CHECK-IN SEBELUMNYA"
                : "✓ CHECK-IN BERHASIL"}
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-white">
              {lastResult.guest?.name ?? lastResult.message}
            </p>
            {lastResult.guest && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {isPro && lastResult.guest.category && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#A27A41] px-3 py-1 font-bold text-white">
                    {lastResult.guest.category === "VIP" && (
                      <Crown className="h-3.5 w-3.5" />
                    )}
                    {lastResult.guest.category}
                  </span>
                )}
                {isPro && lastResult.guest.tableNumber && (
                  <span className="rounded-full bg-white px-3 py-1 font-bold text-[#092119]">
                    MEJA: {lastResult.guest.tableNumber}
                  </span>
                )}
                <span className="rounded-full border border-white/25 px-3 py-1">
                  {lastResult.guest.paxCheckedIn ?? 1} Pax
                </span>
                {isPro && (
                  <button
                    type="button"
                    onClick={() => {
                      const g = lastResult.guest!;
                      const next = !g.souvenirClaimed;
                      startTransition(async () => {
                        await toggleGuestSouvenirAction(token, g.id, next);
                        setLastResult((prev) =>
                          prev && prev.guest
                            ? {
                                ...prev,
                                guest: { ...prev.guest, souvenirClaimed: next },
                              }
                            : prev
                        );
                        void refreshSnapshot();
                      });
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold ${
                      lastResult.guest.souvenirClaimed
                        ? "bg-amber-300 text-amber-950"
                        : "border border-white/30 bg-white/10 text-white"
                    }`}
                  >
                    <Gift className="h-3.5 w-3.5" />
                    {lastResult.guest.souvenirClaimed
                      ? "Suvenir Diambil ✓"
                      : "Tandai Ambil Suvenir"}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Operator Settings & Search */}
        <div className="space-y-4 rounded-2xl border border-white/15 bg-[#113126] p-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[#E7DCCC]/75">
                Nama Operator
              </label>
              <input
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/20 bg-[#092119] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#E7DCCC]/75">
                Jumlah Pax Masuk
              </label>
              <select
                value={pax}
                onChange={(e) => setPax(Number(e.target.value))}
                className="mt-1 min-h-[38px] w-full rounded-xl border border-white/20 bg-[#092119] px-3 text-xs text-white"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} Orang
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isPro && (
            <label className="flex items-center gap-2 text-xs text-[#E7DCCC]">
              <input
                type="checkbox"
                checked={claimSouvenir}
                onChange={(e) => setClaimSouvenir(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              Sekaligus tandai ambil suvenir saat scan
            </label>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleScanOrSubmit(query);
              setQuery("");
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#E7DCCC]/50" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama tamu atau ketik ELV-..."
                className="min-h-[42px] w-full rounded-xl border border-white/20 bg-[#092119] pl-9 pr-3 text-sm text-white"
              />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#A27A41] px-4 text-xs font-semibold text-white"
            >
              <UserCheck className="h-4 w-4" />
              Masuk
            </button>
          </form>

          {matchingGuests.length > 0 && (
            <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/15 bg-[#092119]">
              {matchingGuests.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    handleScanOrSubmit(g.qrCode || g.id);
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs hover:bg-white/5"
                >
                  <div>
                    <p className="font-semibold text-white">{g.name}</p>
                    <p className="text-[11px] text-[#E7DCCC]/70">
                      {g.qrCode}
                      {isPro && g.category ? ` · ${g.category}` : ""}
                      {isPro && g.tableNumber ? ` · Meja ${g.tableNumber}` : ""}
                    </p>
                  </div>
                  {g.checkedIn ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Hadir
                    </span>
                  ) : (
                    <span className="font-semibold text-[#A27A41]">
                      Check-In →
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Walk-In */}
          <div className="border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => setWalkInOpen((o) => !o)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A27A41]"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Tamu Walk-In
            </button>
            {walkInOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!walkInName.trim()) return;
                  startTransition(async () => {
                    const res = await addWalkInGuestAction(token, {
                      name: walkInName.trim(),
                      category: isPro ? walkInCategory : "Reguler",
                      tableNumber: isPro ? walkInTable.trim() : "",
                      pax,
                      operatorName,
                    });
                    playCheckInChime("success");
                    setLastResult({
                      ok: res.ok,
                      status: "ok",
                      message: res.message,
                      guest: res.guest,
                    });
                    setWalkInName("");
                    setWalkInTable("");
                    setWalkInOpen(false);
                    void refreshSnapshot();
                  });
                }}
                className="mt-3 space-y-2.5 rounded-xl bg-[#092119] p-3"
              >
                <input
                  type="text"
                  required
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Nama lengkap tamu walk-in"
                  className="min-h-[38px] w-full rounded-lg border border-white/20 bg-[#113126] px-3 text-xs text-white"
                />
                {isPro && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={walkInCategory}
                      onChange={(e) =>
                        setWalkInCategory(e.target.value as GuestCategory)
                      }
                      className="min-h-[38px] rounded-lg border border-white/20 bg-[#113126] px-2.5 text-xs text-white"
                    >
                      {(["Reguler", "VIP", "Keluarga", "Sahabat"] as const).map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                    <input
                      type="text"
                      value={walkInTable}
                      onChange={(e) => setWalkInTable(e.target.value)}
                      placeholder="Nomor Meja (opsional)"
                      className="min-h-[38px] rounded-lg border border-white/20 bg-[#113126] px-3 text-xs text-white"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={pending}
                  className="min-h-[38px] w-full rounded-lg bg-[#A27A41] text-xs font-semibold text-white"
                >
                  Simpan &amp; Check-In Walk-In
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
