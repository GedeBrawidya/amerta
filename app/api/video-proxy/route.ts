import { NextResponse, type NextRequest } from "next/server";

export async function GET(request: NextRequest) {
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

  const upstreamRes = await fetch(upstreamUrl, {
    headers: upstreamHeaders,
    redirect: "follow",
  });

  if (!upstreamRes.ok && upstreamRes.status !== 206) {
    return NextResponse.json(
      { error: "Video unavailable" },
      { status: upstreamRes.status }
    );
  }

  const contentType = upstreamRes.headers.get("content-type") || "video/mp4";
  if (!contentType.startsWith("video/") && contentType !== "application/octet-stream") {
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

  const contentLength = upstreamRes.headers.get("content-length");
  if (contentLength) responseHeaders.set("Content-Length", contentLength);

  const contentRange = upstreamRes.headers.get("content-range");
  if (contentRange) responseHeaders.set("Content-Range", contentRange);

  return new NextResponse(upstreamRes.body, {
    status: upstreamRes.status,
    headers: responseHeaders,
  });
}
