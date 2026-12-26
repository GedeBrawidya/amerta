import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { constantTimeEquals, getAdminSession } from "@/lib/auth/session";
import { PUBLIC_CACHE_TAG } from "@/lib/db/repository";

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const authHeader = request.headers.get("x-revalidate-secret");
  const hasValidSecret = Boolean(
    secret && authHeader && constantTimeEquals(authHeader, secret)
  );

  if (!hasValidSecret) {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  revalidateTag(PUBLIC_CACHE_TAG, "max");
  revalidatePath("/", "layout");
  revalidatePath("/catalog");
  revalidatePath("/product");

  return NextResponse.json({
    revalidated: true,
    timestamp: new Date().toISOString(),
  });
}
