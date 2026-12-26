export type ParsedVideoEmbed =
  | { kind: "youtube"; embedUrl: string; id: string }
  | { kind: "vimeo"; embedUrl: string; id: string }
  | { kind: "gdrive"; directSrc: string; previewUrl: string; id: string }
  | { kind: "mp4"; src: string }
  | { kind: "iframe"; embedUrl: string };

export function isSupportedVideoUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!url) return false;
  return (
    /\.(mp4|webm|ogg)(\?.*)?$/i.test(url) ||
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)[A-Za-z0-9_-]{6,}/i.test(url) ||
    /vimeo\.com\/(?:video\/)?\d+/i.test(url) ||
    /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=)[A-Za-z0-9_-]{10,}/i.test(url)
  );
}

/**
 * Parses YouTube, Vimeo, MP4, or generic embed URLs into background-safe (hero) or preview-safe (modal) players.
 */
export function parseVideoUrl(
  rawUrl: string,
  options: { autoplay?: boolean; muted?: boolean; loop?: boolean; controls?: boolean } = {}
): ParsedVideoEmbed | null {
  const url = rawUrl.trim();
  if (!url) return null;

  const {
    autoplay = true,
    muted = true,
    loop = true,
    controls = false,
  } = options;

  // Direct video file check
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { kind: "mp4", src: url };
  }

  // YouTube patterns
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch?.[1]) {
    const id = ytMatch[1];
    const params = new URLSearchParams({
      autoplay: autoplay ? "1" : "0",
      mute: muted ? "1" : "0",
      loop: loop ? "1" : "0",
      playlist: id,
      controls: controls ? "1" : "0",
      rel: "0",
      playsinline: "1",
      modestbranding: "1",
    });
    return {
      kind: "youtube",
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`,
    };
  }

  // Vimeo patterns
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    const id = vimeoMatch[1];
    const params = new URLSearchParams({
      autoplay: autoplay ? "1" : "0",
      muted: muted ? "1" : "0",
      loop: loop ? "1" : "0",
      background: controls ? "0" : "1",
      playsinline: "1",
    });
    return {
      kind: "vimeo",
      id,
      embedUrl: `https://player.vimeo.com/video/${id}?${params.toString()}`,
    };
  }

  // Google Drive file share link
  const gdriveMatch = url.match(
    /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*id=)([A-Za-z0-9_-]{10,})/
  );
  if (gdriveMatch?.[1]) {
    const id = gdriveMatch[1];
    return {
      kind: "gdrive",
      id,
      directSrc: `/api/video-proxy?id=${encodeURIComponent(id)}`,
      previewUrl: `https://drive.google.com/file/d/${id}/preview`,
    };
  }

  if (/^https?:\/\//i.test(url)) {
    return { kind: "iframe", embedUrl: url };
  }

  return null;
}

export function isValidMediaPathOrUrl(val: string): boolean {
  if (!val) return false;
  // Disallow protocol-relative URLs (`//evil.com`) and dangerous schemes (`javascript:`, `data:`)
  return /^\/(?!\/)/.test(val) || /^https?:\/\//i.test(val);
}

export function sanitizeSafeHttpUrl(
  raw: string,
  maxLen = 1000
): string {
  const trimmed = raw.trim().slice(0, maxLen);
  if (!trimmed) return "";
  if (/^\/(?!\/)/.test(trimmed) || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return "";
}
