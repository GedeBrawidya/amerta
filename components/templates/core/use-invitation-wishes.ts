"use client";

import { useCallback, useEffect, useState } from "react";
import type { InvitationServerWish } from "./invitation-types";

export interface UnifiedWishEntry {
  id: string;
  name: string;
  attendance: string;
  guests: number;
  eventChoice: string;
  message: string;
  createdAt: string;
  liked?: boolean;
}

function formatRelativeTimeId(isoOrLabel: string): string {
  if (!isoOrLabel) return "Baru saja";
  const parsed = Date.parse(isoOrLabel);
  if (Number.isNaN(parsed)) return isoOrLabel;
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return "Baru saja";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return new Date(parsed).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function mapServerWish(w: InvitationServerWish): UnifiedWishEntry {
  return {
    id: w.id,
    name: w.name,
    attendance: w.attendance || "Hadir",
    guests: typeof w.guests === "number" ? w.guests : 1,
    eventChoice: w.eventChoice || "",
    message: w.message,
    createdAt: formatRelativeTimeId(w.createdAt),
  };
}

export function useInvitationWishes(opts: {
  invitationSlug?: string;
  initialServerWishes?: InvitationServerWish[];
  demoFallbackEntries: UnifiedWishEntry[];
  demoStorageKey: string;
}) {
  const slug = opts.invitationSlug?.trim() || "";
  const isLiveInvitation = Boolean(slug);

  const [entries, setEntries] = useState<UnifiedWishEntry[]>(() => {
    if (isLiveInvitation) {
      return (opts.initialServerWishes ?? []).map(mapServerWish);
    }
    return opts.demoFallbackEntries;
  });

  const hasInitialServerWishes = Array.isArray(opts.initialServerWishes);

  // Hydrate demo localStorage or refresh live wishes asynchronously (skip duplicate initial fetch when SSR already provided wishes)
  useEffect(() => {
    let active = true;

    if (isLiveInvitation) {
      if (hasInitialServerWishes) {
        return () => {
          active = false;
        };
      }
      void fetch(`/api/invitation/${encodeURIComponent(slug)}/wishes`, {
        cache: "no-store",
      })
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            json: {
              ok?: boolean;
              wishes?: {
                id: string;
                name: string;
                attendance: string;
                guests: number;
                event_choice?: string | null;
                message: string;
                created_at: string;
              }[];
            } | null
          ) => {
            if (!active || !json?.ok || !Array.isArray(json.wishes)) return;
            setEntries(
              json.wishes.map((w) =>
                mapServerWish({
                  id: w.id,
                  name: w.name,
                  attendance: w.attendance,
                  guests: w.guests,
                  eventChoice: w.event_choice,
                  message: w.message,
                  createdAt: w.created_at,
                })
              )
            );
          }
        )
        .catch(() => {});
      return () => {
        active = false;
      };
    }

    // Demo mode: read saved entries inside a microtask callback (satisfies React Compiler & avoids cascading sync effect)
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(opts.demoStorageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as UnifiedWishEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setEntries(parsed);
        }
      } catch {
        // Ignore storage read errors
      }
    });

    return () => {
      active = false;
    };
  }, [hasInitialServerWishes, isLiveInvitation, opts.demoStorageKey, slug]);

  const submitWish = useCallback(
    async (input: {
      name: string;
      attendance: string;
      guests?: number;
      eventChoice?: string;
      message: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanName = input.name.trim();
      const cleanMsg = input.message.trim();
      if (!cleanName || !cleanMsg) {
        return { ok: false, error: "Mohon lengkapi nama dan ucapan doa." };
      }

      const optimistic: UnifiedWishEntry = {
        id: `local-${Date.now()}`,
        name: cleanName,
        attendance: input.attendance || "Hadir",
        guests:
          input.attendance === "Berhalangan" ||
          input.attendance === "Tidak Hadir"
            ? 0
            : Math.max(1, input.guests ?? 1),
        eventChoice: input.eventChoice ?? "",
        message: cleanMsg.slice(0, 600),
        createdAt: "Baru saja",
      };

      if (!isLiveInvitation) {
        setEntries((prev) => {
          const next = [optimistic, ...prev];
          try {
            window.localStorage.setItem(
              opts.demoStorageKey,
              JSON.stringify(next)
            );
          } catch {
            // Ignore quota errors
          }
          return next;
        });
        return { ok: true };
      }

      // Optimistic update on live invitation, then reconcile with server response
      setEntries((prev) => [optimistic, ...prev]);
      try {
        const res = await fetch(
          `/api/invitation/${encodeURIComponent(slug)}/wishes`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: optimistic.name,
              attendance: optimistic.attendance,
              guests: optimistic.guests,
              eventChoice: optimistic.eventChoice || null,
              message: optimistic.message,
            }),
          }
        );
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          wish?: {
            id: string;
            name: string;
            attendance: string;
            guests: number;
            event_choice?: string | null;
            message: string;
            created_at: string;
          };
        };
        if (!res.ok || !json.ok || !json.wish) {
          setEntries((prev) => prev.filter((item) => item.id !== optimistic.id));
          return {
            ok: false,
            error: json.error || "Gagal menyimpan konfirmasi kehadiran.",
          };
        }
        const saved = mapServerWish({
          id: json.wish.id,
          name: json.wish.name,
          attendance: json.wish.attendance,
          guests: json.wish.guests,
          eventChoice: json.wish.event_choice,
          message: json.wish.message,
          createdAt: json.wish.created_at,
        });
        setEntries((prev) =>
          prev.map((item) => (item.id === optimistic.id ? saved : item))
        );
        return { ok: true };
      } catch {
        setEntries((prev) => prev.filter((item) => item.id !== optimistic.id));
        return {
          ok: false,
          error: "Koneksi terputus saat menyimpan ucapan. Silakan coba lagi.",
        };
      }
    },
    [isLiveInvitation, opts.demoStorageKey, slug]
  );

  const toggleLike = useCallback((id: string) => {
    setEntries((prev) =>
      prev.map((w) => (w.id === id ? { ...w, liked: !w.liked } : w))
    );
  }, []);

  return {
    entries,
    setEntries,
    submitWish,
    toggleLike,
    isLiveInvitation,
  };
}
