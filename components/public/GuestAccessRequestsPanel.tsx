"use client";

import {
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { updateClientPrivacySettingsAction } from "@/app/client/[token]/actions";
import type { GuestAccessRequest } from "@/lib/types";

interface GuestAccessRequestsPanelProps {
  token: string;
  initialAllowRequests: boolean;
  onAllowRequestsChange?: (next: boolean) => void;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function GuestAccessRequestsPanel({
  token,
  initialAllowRequests,
  onAllowRequestsChange,
}: GuestAccessRequestsPanelProps) {
  const [subTab, setSubTab] = useState<"pending" | "history">("pending");
  const [allowRequests, setAllowRequests] = useState(initialAllowRequests);
  const [requests, setRequests] = useState<GuestAccessRequest[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pendingToggle, startToggleTransition] = useTransition();

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/client/${encodeURIComponent(token)}/access-requests`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        allowAccessRequests?: boolean;
        requests?: GuestAccessRequest[];
      };
      if (json.ok && Array.isArray(json.requests)) {
        setRequests(json.requests);
      }
      if (typeof json.allowAccessRequests === "boolean") {
        setAllowRequests(json.allowAccessRequests);
      }
    } catch {
      // ignore transient network error
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const init = window.setTimeout(() => {
      void fetchRequests();
    }, 0);
    const timer = window.setInterval(() => {
      void fetchRequests();
    }, 5000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(timer);
    };
  }, [fetchRequests]);

  const handleToggleAllow = () => {
    const nextVal = !allowRequests;
    setAllowRequests(nextVal);
    startToggleTransition(async () => {
      const res = await updateClientPrivacySettingsAction(token, {
        allow_access_requests: nextVal,
      });
      if (res.ok) {
        onAllowRequestsChange?.(nextVal);
        setFeedback(
          nextVal
            ? "Permintaan akses perangkat baru diaktifkan."
            : "Permintaan akses perangkat baru dinonaktifkan."
        );
      } else {
        setAllowRequests(!nextVal);
        setFeedback(res.message);
      }
    });
  };

  const handleDecision = async (
    requestId: string,
    decision: "approved" | "rejected"
  ) => {
    setBusyId(requestId);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/client/${encodeURIComponent(token)}/access-requests`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId, decision }),
        }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (json.ok) {
        setFeedback(json.message ?? "Status permintaan diperbarui.");
        await fetchRequests();
      } else {
        setFeedback(json.error ?? "Gagal memperbarui permintaan.");
      }
    } catch {
      setFeedback("Terjadi kesalahan jaringan.");
    } finally {
      setBusyId(null);
    }
  };

  const pendingList = useMemo(
    () => requests.filter((r) => r.status === "pending"),
    [requests]
  );
  const historyList = useMemo(
    () => requests.filter((r) => r.status !== "pending"),
    [requests]
  );

  const visibleList = useMemo(() => {
    const base = subTab === "pending" ? pendingList : historyList;
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.request_code.toLowerCase().includes(q) ||
        r.guest_name.toLowerCase().includes(q) ||
        r.device_label.toLowerCase().includes(q)
    );
  }, [subTab, pendingList, historyList, search]);

  return (
    <div className="space-y-4">
      {/* Toggle Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-white p-5">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-midnight">
            <ShieldCheck className="h-4 w-4 text-[#1C4D3C]" />
            Izinkan Permintaan Akses Perangkat Baru
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Jika aktif, tamu yang membuka link dari perangkat lain dapat meminta
            kode izin untuk membuka undangan.
          </p>
        </div>
        <button
          type="button"
          disabled={pendingToggle}
          onClick={handleToggleAllow}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
            allowRequests ? "bg-[#1C4D3C]" : "bg-slate-300"
          }`}
          aria-pressed={allowRequests}
          aria-label="Toggle izinkan permintaan akses"
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              allowRequests ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {feedback && (
        <p className="rounded-xl border border-[#1C4D3C]/20 bg-[#F2F6F4] px-4 py-2.5 text-xs font-medium text-[#1C4D3C]">
          {feedback}
        </p>
      )}

      {/* Main List Card */}
      <div className="space-y-4 rounded-2xl border border-hairline bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-hairline bg-paper p-1">
            <button
              type="button"
              onClick={() => setSubTab("pending")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                subTab === "pending"
                  ? "bg-white text-midnight shadow-xs"
                  : "text-ink-muted hover:text-midnight"
              }`}
            >
              Menunggu Izin ({pendingList.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("history")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                subTab === "history"
                  ? "bg-white text-midnight shadow-xs"
                  : "text-ink-muted hover:text-midnight"
              }`}
            >
              Riwayat Akses ({historyList.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => void fetchRequests()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3 py-1.5 text-xs font-medium hover:bg-paper"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 opacity-40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode permintaan, nama tamu, atau perangkat..."
            className="min-h-[40px] w-full rounded-xl border border-hairline pl-10 pr-4 text-sm"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat permintaan akses...
          </div>
        ) : visibleList.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-muted">
            {subTab === "pending"
              ? "Tidak ada permintaan akses yang menunggu persetujuan."
              : "Belum ada riwayat akses perangkat."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleList.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-midnight px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-white">
                      {req.request_code}
                    </span>
                    <span className="text-sm font-semibold text-midnight">
                      {req.guest_name}
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {req.device_label} · Diajukan {formatDateTime(req.created_at)}
                    {req.resolved_at
                      ? ` · Diproses ${formatDateTime(req.resolved_at)}`
                      : ""}
                  </p>
                </div>

                {req.status === "pending" ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleDecision(req.id, "rejected")}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Tolak
                    </button>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleDecision(req.id, "approved")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1C4D3C] px-3 py-1.5 text-xs font-semibold text-[#E7DCCC] hover:bg-[#092119] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Izinkan
                    </button>
                  </div>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                      req.status === "approved"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : req.status === "rejected"
                        ? "border-rose-200 bg-rose-50 text-rose-700"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    {req.status === "approved" ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" /> Diizinkan
                      </>
                    ) : req.status === "rejected" ? (
                      <>
                        <XCircle className="h-3 w-3" /> Ditolak
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3" /> Kedaluwarsa
                      </>
                    )}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
