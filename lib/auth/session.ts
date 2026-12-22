import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  createSupabaseAuthClient,
  isSupabaseConfigured,
} from "../db/supabase-server";
import {
  INACTIVITY_TIMEOUT_MS,
  LAST_ACTIVE_COOKIE,
  SESSION_COOKIE_NAME,
  signAdminToken,
  verifyAdminToken,
} from "./token";

export interface AdminSession {
  email: string;
  role: "owner";
  provider: "supabase" | "local";
}

function isAllowedAdminEmail(email: string): boolean {
  const allowlist = process.env.ADMIN_ALLOWED_EMAILS;
  if (!allowlist || !allowlist.trim()) return true;
  const allowed = allowlist
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

function constantTimeEquals(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a, "utf8").digest();
  const hashB = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(hashA, hashB);
}

function getLocalAdminCredentials(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL || "admin@amerta.id";
  const envPassword = process.env.ADMIN_PASSWORD;
  if (envPassword) {
    return { email, password: envPassword };
  }
  if (process.env.NODE_ENV !== "production") {
    return { email, password: "amerta2026" };
  }
  return null;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  await connection();
  const cookieStore = await cookies();

  // Check inactivity expiry first
  const lastActiveRaw = cookieStore.get(LAST_ACTIVE_COOKIE)?.value;
  if (lastActiveRaw) {
    const lastActive = Number(lastActiveRaw);
    if (!Number.isNaN(lastActive) && Date.now() - lastActive > INACTIVITY_TIMEOUT_MS) {
      return null;
    }
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseAuthClient();
    if (supabase) {
      const { data, error } = await supabase.auth.getUser();
      if (!error && data.user?.email && isAllowedAdminEmail(data.user.email)) {
        return {
          email: data.user.email,
          role: "owner",
          provider: "supabase",
        };
      }
    }
  }

  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifyAdminToken(token);
  if (!payload || !isAllowedAdminEmail(payload.email)) {
    return null;
  }

  return {
    email: payload.email,
    role: payload.role,
    provider: "local",
  };
}

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/gerbang-amerta");
  }
  return session;
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const cookieStore = await cookies();
  const normalizedEmail = email.trim().toLowerCase();

  if (!isAllowedAdminEmail(normalizedEmail)) {
    return { ok: false, error: "Email atau password salah." };
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseAuthClient();
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error || !data.user?.email) {
        return {
          ok: false,
          error: error?.message || "Email atau password tidak sesuai.",
        };
      }
      cookieStore.set(LAST_ACTIVE_COOKIE, String(Date.now()), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24,
      });
      return {
        ok: true,
        session: {
          email: data.user.email,
          role: "owner",
          provider: "supabase",
        },
      };
    }
  }

  const creds = getLocalAdminCredentials();
  if (!creds) {
    return {
      ok: false,
      error:
        "Konfigurasi autentikasi server belum lengkap (ADMIN_PASSWORD atau Supabase Auth).",
    };
  }

  const emailMatch = constantTimeEquals(
    normalizedEmail,
    creds.email.toLowerCase()
  );
  const passwordMatch = constantTimeEquals(password, creds.password);

  if (!emailMatch || !passwordMatch) {
    return { ok: false, error: "Email atau password salah." };
  }

  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12h max lifetime
  const token = await signAdminToken({
    email: creds.email,
    role: "owner",
    exp,
  });

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  cookieStore.set(LAST_ACTIVE_COOKIE, String(Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return {
    ok: true,
    session: {
      email: creds.email,
      role: "owner",
      provider: "local",
    },
  };
}

export async function signOutAdmin(): Promise<void> {
  const cookieStore = await cookies();
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseAuthClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(LAST_ACTIVE_COOKIE);
}

export async function sendAdminPasswordReset(
  email: string,
  origin: string
): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      message:
        "Mode autentikasi lokal aktif: perbarui variabel ADMIN_PASSWORD di environment server Anda untuk mengganti password.",
    };
  }
  const supabase = await createSupabaseAuthClient();
  if (!supabase) {
    return { ok: false, message: "Klien autentikasi tidak tersedia." };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${origin}/gerbang-amerta`,
  });
  if (error) {
    return { ok: false, message: error.message };
  }
  return {
    ok: true,
    message:
      "Tautan reset password telah dikirim jika email tersebut terdaftar sebagai admin.",
  };
}
