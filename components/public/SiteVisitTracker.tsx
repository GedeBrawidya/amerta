"use client";

import { useEffect } from "react";

const SESSION_KEY = "amerta_visit_recorded_v1";

export function SiteVisitTracker() {
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore storage errors
    }

    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_name: "page_view" }),
      keepalive: true,
    }).catch(() => {});
  }, []);

  return null;
}
