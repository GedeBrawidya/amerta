"use client";

import { track } from "@vercel/analytics";

export type AmertaEventName =
  | "cta_whatsapp"
  | "see_detail"
  | "view_demo"
  | "catalog_filter"
  | "scroll_depth_60";

export type TrackPayload = Record<string, string | number | boolean | null>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: Record<string, unknown>[];
  }
}

export function trackAmertaEvent(
  eventName: AmertaEventName,
  payload: TrackPayload = {}
): void {
  try {
    track(eventName, payload);
  } catch {
    // Ignore when Vercel Analytics is unavailable locally
  }

  if (typeof window !== "undefined") {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, payload);
    }
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...payload });
    }

    try {
      const metadata: Record<string, string | number | boolean> = {};
      for (const [k, v] of Object.entries(payload)) {
        if (v !== null) metadata[k] = v;
      }

      const body = JSON.stringify({
        event_name: eventName,
        product_id:
          typeof payload.product_id === "string" ? payload.product_id : null,
        product_name:
          typeof payload.product_name === "string" ? payload.product_name : null,
        metadata,
      });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.sendBeacon === "function"
      ) {
        const blob = new Blob([body], { type: "application/json" });
        navigator.sendBeacon("/api/analytics", blob);
      } else {
        void fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        });
      }
    } catch {
      // Non-blocking telemetry
    }
  }
}
