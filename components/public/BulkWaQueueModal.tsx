"use client";

import {
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  RefreshCw,
  RotateCw,
  Send,
  X,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { WaSendJob } from "@/lib/types";

interface BulkWaQueueModalProps {
  open: boolean;
  onClose: () => void;
  token: string;
  canUseBulk: boolean;
  packageLabel: string;
  selectedGuestIds: string[];
  unsentWithPhoneCount: number;
  customTemplate?: string;
  onJobsUpdated?: () => void;
  onOpenFastQueue?: () => void;
}

export function BulkWaQueueModal({
  open,
  onClose,
  token,
  canUseBulk,
  packageLabel,
  selectedGuestIds,
  unsentWithPhoneCount,
  customTemplate,
  onJobsUpdated,
  onOpenFastQueue,
}: BulkWaQueueModalProps) {
  const [jobs, setJobs] = useState<WaSendJob[]>([]);
  const [provider, setProvider] = useState<string>("mock");
  const [dailyLimit, setDailyLimit] = useState<number>(50);
  const [sentToday, setSentToday] = useState<number>(0);
  const [remainingToday, setRemainingToday] = useState<number>(50);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/client/${encodeURIComponent(token)}/wa-bulk`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        provider?: string;
        dailyLimit?: number;
        sentToday?: number;
        remainingToday?: number;
        jobs?: WaSendJob[];
      };
      if (json.ok && Array.isArray(json.jobs)) {
        setJobs(json.jobs);
      }
      if (json.provider) setProvider(json.provider);
      if (typeof json.dailyLimit === "number") setDailyLimit(json.dailyLimit);
      if (typeof json.sentToday === "number") setSentToday(json.sentToday);
      if (typeof json.remainingToday === "number") {
        setRemainingToday(json.remainingToday);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!open || !canUseBulk) return;
    const init = window.setTimeout(() => {
      void loadJobs();
    }, 0);
    const timer = window.setInterval(() => {
      void loadJobs();
    }, 5000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(timer);
    };
  }, [open, canUseBulk, loadJobs]);

  if (!open) return null;

  if (!canUseBulk) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
        <div className="w-full max-w-md rounded-2xl border border-hairline bg-white p-6 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <Crown className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-midnight">
                  Upgrade ke Paket Premium
                </h3>
                <p className="text-[11px] text-ink-muted">
                  Paket aktif saat ini: {packageLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-ink-muted hover:bg-paper"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Fitur <strong>Kirim Bulk Auto-Send WhatsApp</strong> (otomatis di
            background, maks. <strong>50 pesan/hari</strong> untuk Premium &amp;
            jeda acak 15–45 detik) tersedia mulai paket{" "}
            <strong>Elve Premium</strong>. Pada paket Classic, gunakan{" "}
            <strong>Antrean Cepat</strong> untuk kirim berurutan langsung dari
            WhatsApp Anda secara gratis.
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {onOpenFastQueue && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFastQueue();
                }}
                className="rounded-xl bg-[#1C4D3C] px-4 py-2 text-xs font-semibold text-[#E7DCCC] hover:bg-[#092119]"
              >
                Pakai Antrean Cepat
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-hairline px-4 py-2 text-xs font-semibold hover:bg-paper"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleEnqueue = async (mode: "selected" | "all-unsent") => {
    setSending(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(
        `/api/client/${encodeURIComponent(token)}/wa-bulk`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guestIds: mode === "selected" ? selectedGuestIds : undefined,
            onlyUnsent: mode === "all-unsent",
            customTemplate,
          }),
        }
      );
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (json.ok) {
        setFeedback(json.message ?? "Antrean pengiriman dibuat.");
        await loadJobs();
        onJobsUpdated?.();
      } else {
        setError(json.error ?? "Gagal membuat antrean kirim.");
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setSending(false);
    }
  };

  const handleRetry = async (jobId: string) => {
    try {
      const res = await fetch(
        `/api/client/${encodeURIComponent(token)}/wa-bulk`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ retryJobId: jobId }),
        }
      );
      const json = (await res.json()) as { ok?: boolean; message?: string };
      if (json.ok) {
        setFeedback(json.message ?? "Job dijadwalkan ulang.");
        await loadJobs();
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-hairline bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-hairline p-5">
          <div>
            <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-midnight">
              <Send className="h-4 w-4 text-[#1C4D3C]" />
              Kirim Bulk Auto-Send WhatsApp
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Pengiriman bertahap di background dengan jeda acak{" "}
              <strong>15–45 detik</strong> · Kuota hari ini:{" "}
              <strong>
                {sentToday}/{dailyLimit}
              </strong>{" "}
              (sisa {remainingToday}) · Provider:{" "}
              <span className="font-mono font-semibold uppercase">
                {provider}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-ink-muted hover:bg-paper"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="space-y-3 border-b border-hairline bg-paper/50 p-5">
          <div className="flex flex-wrap gap-2">
            {selectedGuestIds.length > 0 && (
              <button
                type="button"
                disabled={sending}
                onClick={() => void handleEnqueue("selected")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C4D3C] px-4 py-2 text-xs font-semibold text-[#E7DCCC] hover:bg-[#092119] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim ke {selectedGuestIds.length} Tamu Terpilih
              </button>
            )}
            <button
              type="button"
              disabled={sending || unsentWithPhoneCount === 0}
              onClick={() => void handleEnqueue("all-unsent")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#1C4D3C] px-4 py-2 text-xs font-semibold text-[#1C4D3C] hover:bg-[#F2F6F4] disabled:opacity-40"
            >
              {sending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Kirim ke Semua yang Belum Dikirim ({unsentWithPhoneCount})
            </button>
          </div>
          {feedback && (
            <p className="text-xs font-medium text-emerald-700">{feedback}</p>
          )}
          {error && (
            <p className="text-xs font-medium text-rose-700">{error}</p>
          )}
        </div>

        {/* Queue Status */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Antrean &amp; Status Job ({jobs.length})
            </p>
            <button
              type="button"
              onClick={() => void loadJobs()}
              className="inline-flex items-center gap-1 rounded-lg border border-hairline px-2.5 py-1 text-[11px] font-medium hover:bg-paper"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
          </div>

          {loading && jobs.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat status antrean...
            </div>
          ) : jobs.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              Belum ada antrean pengiriman bulk.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="text-xs font-semibold text-midnight">
                      {job.guest_name}{" "}
                      <span className="font-normal text-ink-muted">
                        ({job.phone})
                      </span>
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Jadwal:{" "}
                      {new Date(job.scheduled_at).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                      {job.last_error ? ` · ${job.last_error}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {job.status === "sent" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> Sent
                      </span>
                    ) : job.status === "failed" ? (
                      <>
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                          <XCircle className="h-3 w-3" /> Failed
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleRetry(job.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-hairline px-2 py-0.5 text-[11px] font-medium hover:bg-paper"
                        >
                          <RotateCw className="h-3 w-3" /> Retry
                        </button>
                      </>
                    ) : job.status === "sending" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                        <Loader2 className="h-3 w-3 animate-spin" /> Sending
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                        <Clock className="h-3 w-3" /> Queued
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
