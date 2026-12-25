import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MAX_PROXY_BYTES = 80 * 1024 * 1024; // 80 MB safety cap

export async function GET(request: NextRequest) {
  const rl = checkRateLimit({
    namespace: "video-proxy",
    identifier: getClientIp(request),
    limit: 40,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many video requests" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id || !/^[A-Za-z0-9_-]{10,64}$/.test(id)) {
    return NextResponse.json({ error: "Invalid Drive ID" }, { status: 400 });
  }

  const upstreamUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
    id
  )}&export=download`;

  const rangeHeader = request.headers.get("range");
  const upstreamHeaders = new Headers();
  if (rangeHeader) {
    upstreamHeaders.set("range", rangeHeader);
  }

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(upstreamUrl, {
      headers: upstreamHeaders,
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return NextResponse.json(
      { error: "Video upstream timeout" },
      { status: 504 }
    );
  }

  if (!upstreamRes.ok && upstreamRes.status !== 206) {
    return NextResponse.json(
      { error: "Video unavailable" },
      { status: upstreamRes.status }
    );
  }

  const contentLengthRaw = upstreamRes.headers.get("content-length");
  if (contentLengthRaw) {
    const parsedLength = Number.parseInt(contentLengthRaw, 10);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_PROXY_BYTES) {
      return NextResponse.json(
        { error: "Ukuran video melebihi batas streaming (80 MB)." },
        { status: 413 }
      );
    }
  }

  const contentType = upstreamRes.headers.get("content-type") || "video/mp4";
  if (
    !contentType.startsWith("video/") &&
    contentType !== "application/octet-stream"
  ) {
    return NextResponse.json(
      { error: "Upstream response is not a video stream" },
      { status: 502 }
    );
  }

  const responseHeaders = new Headers({
    "Content-Type": contentType.startsWith("video/") ? contentType : "video/mp4",
    "Content-Disposition": "inline",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
  });

  if (contentLengthRaw) responseHeaders.set("Content-Length", contentLengthRaw);

  const contentRange = upstreamRes.headers.get("content-range");
  if (contentRange) responseHeaders.set("Content-Range", contentRange);

  return new NextResponse(upstreamRes.body, {
    status: upstreamRes.status,
    headers: responseHeaders,
  });
}
