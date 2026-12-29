"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientGuestItem } from "@/lib/types";
import {
  getDefaultWelcomeConfig,
  loadWelcomeConfig,
  saveWelcomeConfig,
  type WelcomeScreenConfig,
} from "@/lib/welcome-screen-config";
import { playCheckInChime } from "./GuestCameraScanner";
import { WelcomeScreenView } from "./WelcomeScreenView";

interface WelcomeDisplayClientProps {
  token: string;
  clientLabel: string;
  initialGuest: ClientGuestItem | null;
  initialCheckinAt: string | null;
  defaultPhotoUrl?: string;
}

export function WelcomeDisplayClient({
  token,
  clientLabel,
  initialGuest,
  initialCheckinAt,
  defaultPhotoUrl = "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg",
}: WelcomeDisplayClientProps) {
  // Start in Idle (couple photo + name) unless a fresh check-in arrives
  const [activeGuest, setActiveGuest] = useState<ClientGuestItem | null>(
    initialGuest
  );
  const [activeGuestKey, setActiveGuestKey] = useState<number>(() => Date.now());
  const [config, setConfig] = useState<WelcomeScreenConfig>(() =>
    getDefaultWelcomeConfig(clientLabel, "invitation", defaultPhotoUrl)
  );
  const lastStampRef = useRef<string | null>(initialCheckinAt);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setConfig(loadWelcomeConfig(token, clientLabel, defaultPhotoUrl));
    }, 0);
    return () => window.clearTimeout(id);
  }, [token, clientLabel, defaultPhotoUrl]);

  const handleUpdateConfig = (next: WelcomeScreenConfig) => {
    setConfig(next);
    saveWelcomeConfig(token, next);
  };

  const handleIdle = useCallback(() => {
    setActiveGuest(null);
  }, []);

  useEffect(() => {
    const id = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/guestbook/${token}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          ok?: boolean;
          guests?: ClientGuestItem[];
          lastCheckinGuestId?: string | null;
          lastCheckinAt?: string | null;
        };
        if (
          json.ok &&
          json.lastCheckinGuestId &&
          json.lastCheckinAt &&
          json.lastCheckinAt !== lastStampRef.current
        ) {
          lastStampRef.current = json.lastCheckinAt;
          const found =
            json.guests?.find((g) => g.id === json.lastCheckinGuestId) ?? null;
          if (found) {
            setActiveGuest(found);
            setActiveGuestKey(Date.now());
            playCheckInChime(found.category === "VIP" ? "vip" : "success");
          }
        }
      } catch {
        // ignore transient network errors
      }
    }, 2500);
    return () => window.clearInterval(id);
  }, [token]);

  return (
    <WelcomeScreenView
      clientLabel={clientLabel}
      activeGuest={activeGuest}
      activeGuestKey={activeGuestKey}
      onIdle={handleIdle}
      defaultPhotoUrl={defaultPhotoUrl}
      config={config}
      onChangeConfig={handleUpdateConfig}
    />
  );
}
