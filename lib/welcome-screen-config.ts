export type WelcomeSourceMode = "invitation" | "wo-custom";

export type WelcomeThemeId = "emerald" | "ivory" | "midnight";

export interface WelcomeScreenConfig {
  sourceMode: WelcomeSourceMode;
  theme: WelcomeThemeId;
  topLabel: string;
  eventTitle: string;
  greetingText: string;
  standbySubtitle: string;
  footerText: string;
  couplePhotoUrl: string;
  showIdlePhoto: boolean;
  guestDisplaySeconds: number;
  showCategory: boolean;
  showTable: boolean;
  showCheckInTime: boolean;
  showFrameBorder: boolean;
}

export interface WelcomeThemeStyle {
  id: WelcomeThemeId;
  label: string;
  bgClass: string;
  textClass: string;
  mutedTextClass: string;
  accentTextClass: string;
  borderClass: string;
  radialGlow: string;
  badgeClass: string;
  tableBadgeClass: string;
  controlClass: string;
}

export const WELCOME_THEMES: Record<WelcomeThemeId, WelcomeThemeStyle> = {
  emerald: {
    id: "emerald",
    label: "Emerald Editorial",
    bgClass: "bg-[#092119]",
    textClass: "text-white",
    mutedTextClass: "text-[#E7DCCC]/75",
    accentTextClass: "text-[#C59B5F]",
    borderClass: "border-[#A27A41]/30",
    radialGlow:
      "radial-gradient(circle at 50% 35%, rgba(162,122,65,0.22), transparent 65%)",
    badgeClass:
      "border border-[#A27A41]/70 bg-[#A27A41]/20 text-[#F7E7C4]",
    tableBadgeClass: "bg-[#E7DCCC] text-[#092119]",
    controlClass:
      "border-white/15 bg-white/5 text-[#E7DCCC] hover:bg-white/15",
  },
  ivory: {
    id: "ivory",
    label: "Ivory Classic",
    bgClass: "bg-[#F7F3EC]",
    textClass: "text-[#092119]",
    mutedTextClass: "text-[#5B6B58]",
    accentTextClass: "text-[#8E6932]",
    borderClass: "border-[#092119]/15",
    radialGlow:
      "radial-gradient(circle at 50% 35%, rgba(162,122,65,0.12), transparent 65%)",
    badgeClass:
      "border border-[#8E6932]/40 bg-[#8E6932]/10 text-[#6F5023]",
    tableBadgeClass: "bg-[#092119] text-[#F7F3EC]",
    controlClass:
      "border-[#092119]/15 bg-white/80 text-[#092119] hover:bg-white",
  },
  midnight: {
    id: "midnight",
    label: "Midnight Gold",
    bgClass: "bg-[#111210]",
    textClass: "text-[#FAF7F2]",
    mutedTextClass: "text-[#CFC9BE]/70",
    accentTextClass: "text-[#C8A97E]",
    borderClass: "border-[#C8A97E]/25",
    radialGlow:
      "radial-gradient(circle at 50% 35%, rgba(200,169,126,0.16), transparent 65%)",
    badgeClass:
      "border border-[#C8A97E]/50 bg-[#C8A97E]/15 text-[#F1DEC0]",
    tableBadgeClass: "bg-[#C8A97E] text-[#111210]",
    controlClass:
      "border-white/15 bg-white/5 text-[#FAF7F2] hover:bg-white/15",
  },
};

export function getDefaultWelcomeConfig(
  clientLabel: string,
  sourceMode: WelcomeSourceMode = "invitation",
  defaultPhotoUrl = "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg"
): WelcomeScreenConfig {
  if (sourceMode === "wo-custom") {
    return {
      sourceMode: "wo-custom",
      theme: "emerald",
      topLabel: "Welcome Reception",
      eventTitle: clientLabel,
      greetingText: "Selamat Datang",
      standbySubtitle: "Silakan tunjukkan kode QR Anda di meja registrasi.",
      footerText: `${clientLabel} · Managed by Wedding Organizer`,
      couplePhotoUrl: defaultPhotoUrl,
      showIdlePhoto: true,
      guestDisplaySeconds: 10,
      showCategory: true,
      showTable: true,
      showCheckInTime: true,
      showFrameBorder: true,
    };
  }
  return {
    sourceMode: "invitation",
    theme: "emerald",
    topLabel: "The Wedding Celebration",
    eventTitle: clientLabel,
    greetingText: "Selamat Datang & Terima Kasih Atas Kehadirannya",
    standbySubtitle: "Silakan tunjukkan E-Ticket QR Anda di meja registrasi.",
    footerText: `The Wedding of ${clientLabel}`,
    couplePhotoUrl: defaultPhotoUrl,
    showIdlePhoto: true,
    guestDisplaySeconds: 10,
    showCategory: true,
    showTable: true,
    showCheckInTime: true,
    showFrameBorder: true,
  };
}

export function getWelcomeStorageKey(token: string): string {
  return `elve_welcome_cfg_v1_${token}`;
}

export function loadWelcomeConfig(
  token: string,
  clientLabel: string,
  defaultPhotoUrl = "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg"
): WelcomeScreenConfig {
  const fallback = getDefaultWelcomeConfig(
    clientLabel,
    "invitation",
    defaultPhotoUrl
  );
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(getWelcomeStorageKey(token));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WelcomeScreenConfig>;
    return {
      ...fallback,
      ...parsed,
      couplePhotoUrl:
        typeof parsed.couplePhotoUrl === "string" &&
        parsed.couplePhotoUrl.trim()
          ? parsed.couplePhotoUrl
          : fallback.couplePhotoUrl,
      guestDisplaySeconds:
        typeof parsed.guestDisplaySeconds === "number" &&
        parsed.guestDisplaySeconds >= 3 &&
        parsed.guestDisplaySeconds <= 60
          ? parsed.guestDisplaySeconds
          : 10,
      theme:
        parsed.theme && parsed.theme in WELCOME_THEMES
          ? parsed.theme
          : fallback.theme,
      sourceMode:
        parsed.sourceMode === "wo-custom" ? "wo-custom" : "invitation",
    };
  } catch {
    return fallback;
  }
}

export function saveWelcomeConfig(
  token: string,
  config: WelcomeScreenConfig
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getWelcomeStorageKey(token),
      JSON.stringify(config)
    );
  } catch {
    // ignore storage quota errors
  }
}
