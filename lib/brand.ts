export const BRAND_NAME = "Elve";

export const BRAND_LOGOS = {
  /** Cream text + gold leaves on dark green background (favicon / app icon / dark square badge) */
  darkSquare: "/images/brand/logo-dark.png",
  /** Cream text + gold leaves on transparent background (for dark surfaces) */
  darkTransparent: "/images/brand/logo-dark-transparent.png",
  /** Dark green text + gold leaves on cream background (light square badge) */
  lightSquare: "/images/brand/logo-light.png",
  /** Dark green text + gold leaves on transparent background (for light surfaces) */
  lightTransparent: "/images/brand/logo-light-transparent.png",
} as const;

/** Canonical Cloudinary media for hero sections */
export const HERO_MEDIA = {
  /** Beranda hero background video */
  homeVideoUrl:
    "https://res.cloudinary.com/w5v9ktd6/video/upload/v1796877085/gemini_generated_video_a6c23c35.mp4",
  /** Product hero cover image & Beranda video poster fallback */
  coverImageUrl:
    "https://res.cloudinary.com/w5v9ktd6/image/upload/v1798558306/cover_hero_elve.jpg",
} as const;
