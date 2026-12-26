import { isValidMediaPathOrUrl } from "./media";
import type { DemoMusicTrack, Product, ProductStyleItem } from "./types";
import { PRODUCT_STYLES } from "./types";

export const LUXURY_CLEAN_MUSIC_KEY = "luxury-clean";

export interface DemoMusicStyleSlot {
  key: string;
  label: string;
  description?: string;
}

/**
 * Normalize a product style value into its demo music slot key.
 * `luxury` and `clean` intentionally share a single slot (`luxury-clean`).
 */
export function normalizeDemoMusicStyleKey(style: string): string {
  const normalized = style.trim().toLowerCase();
  if (normalized === "luxury" || normalized === "clean") {
    return LUXURY_CLEAN_MUSIC_KEY;
  }
  return normalized;
}

/**
 * Build the ordered list of selectable demo music slots from the active catalog styles.
 * `luxury` and `clean` are merged into one combined slot ("Luxury & Clean").
 */
export function getDemoMusicStyleSlots(
  catalogStyles?: ProductStyleItem[]
): DemoMusicStyleSlot[] {
  const source =
    catalogStyles && catalogStyles.length > 0 ? catalogStyles : PRODUCT_STYLES;

  const slots: DemoMusicStyleSlot[] = [];
  const seen = new Set<string>();

  for (const item of source) {
    const rawValue = item.value.trim().toLowerCase();
    if (!rawValue) continue;

    if (rawValue === "luxury" || rawValue === "clean") {
      if (!seen.has(LUXURY_CLEAN_MUSIC_KEY)) {
        seen.add(LUXURY_CLEAN_MUSIC_KEY);
        slots.push({
          key: LUXURY_CLEAN_MUSIC_KEY,
          label: "Luxury & Clean",
          description: "Berlaku untuk gaya Luxury dan Clean sekaligus.",
        });
      }
      continue;
    }

    if (!seen.has(rawValue)) {
      seen.add(rawValue);
      slots.push({
        key: rawValue,
        label: item.label,
        description:
          rawValue === "bali"
            ? "Lagu demo untuk undangan Style Bali."
            : rawValue === "jawa"
            ? "Lagu demo untuk undangan Style Jawa."
            : rawValue === "custom"
            ? "Lagu demo untuk katalog Custom."
            : `Lagu demo untuk gaya ${item.label}.`,
      });
    }
  }

  return slots;
}

export function getDemoMusicStyleLabel(
  key: string,
  slots: DemoMusicStyleSlot[]
): string {
  const normalized = key.trim().toLowerCase();
  const found = slots.find((slot) => slot.key === normalized);
  if (found) return found.label;
  if (normalized === LUXURY_CLEAN_MUSIC_KEY) return "Luxury & Clean";
  return normalized
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

/**
 * Map every already-assigned style key to the track that owns it.
 * Pass `excludeTrackId` when editing an existing track so its own styles stay selectable.
 */
export function getAssignedDemoMusicStyleMap(
  tracks: DemoMusicTrack[],
  excludeTrackId?: string
): Map<string, DemoMusicTrack> {
  const map = new Map<string, DemoMusicTrack>();
  for (const track of tracks) {
    if (excludeTrackId && track.id === excludeTrackId) continue;
    for (const rawKey of track.style_keys) {
      const key = normalizeDemoMusicStyleKey(rawKey);
      if (key && !map.has(key)) {
        map.set(key, track);
      }
    }
  }
  return map;
}

/**
 * Resolve the demo audio URL for a catalog product based on its styles.
 * Specific/regional styles (e.g. `bali`, `jawa`, or custom styles) take priority
 * over the shared `luxury-clean` slot, so a design tagged `["jawa", "luxury"]`
 * plays the Javanese track instead of the general Luxury & Clean track.
 */
export function resolveDemoMusicUrlForProduct(
  product: Pick<Product, "gaya">,
  tracks?: DemoMusicTrack[]
): string | undefined {
  if (!tracks || tracks.length === 0 || !product.gaya || product.gaya.length === 0) {
    return undefined;
  }

  const byKey = new Map<string, string>();
  for (const track of tracks) {
    const url = track.audio_url?.trim();
    if (!url) continue;
    for (const rawKey of track.style_keys) {
      const key = normalizeDemoMusicStyleKey(rawKey);
      if (key && !byKey.has(key)) {
        byKey.set(key, url);
      }
    }
  }

  const candidateKeys = product.gaya
    .map((g) => normalizeDemoMusicStyleKey(g))
    .filter(Boolean);

  // Specific styles first (bali, jawa, custom, or newly added styles)
  for (const key of candidateKeys) {
    if (key !== LUXURY_CLEAN_MUSIC_KEY && byKey.has(key)) {
      return byKey.get(key);
    }
  }

  // Fallback to combined Luxury & Clean slot
  if (candidateKeys.includes(LUXURY_CLEAN_MUSIC_KEY)) {
    return byKey.get(LUXURY_CLEAN_MUSIC_KEY);
  }

  return undefined;
}

export function isValidDemoAudioUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return isValidMediaPathOrUrl(trimmed);
}
