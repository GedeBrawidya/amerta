import { normalizeWhatsAppNumber } from "./whatsapp";

export type WaGatewayProvider =
  | "baileys"
  | "fonnte"
  | "waha"
  | "webhook"
  | "mock";

export interface WaSendPayload {
  phone: string;
  message: string;
  guestName?: string;
  jobId?: string;
  sessionId?: string;
}

export interface WaSendResult {
  ok: boolean;
  provider: WaGatewayProvider;
  externalId?: string;
  error?: string;
}

export function getConfiguredWaProvider(): WaGatewayProvider {
  const raw = (process.env.WA_PROVIDER ?? "").trim().toLowerCase();
  if (
    raw === "baileys" ||
    raw === "fonnte" ||
    raw === "waha" ||
    raw === "webhook" ||
    raw === "mock"
  ) {
    return raw;
  }
  if (process.env.BAILEYS_WORKER_URL) return "baileys";
  if (process.env.FONNTE_TOKEN) return "fonnte";
  if (process.env.WAHA_API_URL) return "waha";
  if (process.env.WA_WEBHOOK_URL) return "webhook";
  return "mock";
}

async function sendViaBaileysWorker(
  payload: WaSendPayload
): Promise<WaSendResult> {
  const workerUrl = process.env.BAILEYS_WORKER_URL?.replace(/\/+$/, "");
  if (!workerUrl) {
    return {
      ok: false,
      provider: "baileys",
      error: "BAILEYS_WORKER_URL belum dikonfigurasi di .env",
    };
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (process.env.BAILEYS_WORKER_SECRET) {
    headers["Authorization"] = `Bearer ${process.env.BAILEYS_WORKER_SECRET}`;
  }

  const res = await fetch(`${workerUrl}/send`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      phone: payload.phone,
      message: payload.message,
      jobId: payload.jobId,
      sessionId: payload.sessionId || "default",
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    id?: string;
    error?: string;
  };

  if (!res.ok || data.ok === false) {
    return {
      ok: false,
      provider: "baileys",
      error: data.error || `HTTP ${res.status}`,
    };
  }

  return {
    ok: true,
    provider: "baileys",
    externalId: data.id,
  };
}

async function sendViaFonnte(
  phone: string,
  message: string
): Promise<WaSendResult> {
  const token = process.env.FONNTE_TOKEN;
  if (!token) {
    return {
      ok: false,
      provider: "fonnte",
      error: "FONNTE_TOKEN belum dikonfigurasi di .env",
    };
  }
  const url = process.env.FONNTE_API_URL || "https://api.fonnte.com/send";
  const body = new URLSearchParams({
    target: phone,
    message,
  });
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: token,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const data = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    reason?: string;
    detail?: string;
    id?: string | string[];
  };

  if (!res.ok || data.status === false) {
    return {
      ok: false,
      provider: "fonnte",
      error: data.reason || data.detail || `HTTP ${res.status}`,
    };
  }

  return {
    ok: true,
    provider: "fonnte",
    externalId: Array.isArray(data.id) ? data.id[0] : data.id,
  };
}

async function sendViaWaha(
  phone: string,
  message: string
): Promise<WaSendResult> {
  const baseUrl = process.env.WAHA_API_URL?.replace(/\/+$/, "");
  if (!baseUrl) {
    return {
      ok: false,
      provider: "waha",
      error: "WAHA_API_URL belum dikonfigurasi di .env",
    };
  }
  const session = process.env.WAHA_SESSION || "default";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (process.env.WAHA_API_KEY) {
    headers["X-Api-Key"] = process.env.WAHA_API_KEY;
  }

  const res = await fetch(`${baseUrl}/api/sendText`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      session,
      chatId: `${phone}@c.us`,
      text: message,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return {
      ok: false,
      provider: "waha",
      error: errText.slice(0, 240) || `HTTP ${res.status}`,
    };
  }

  const data = (await res.json().catch(() => ({}))) as { id?: string };
  return {
    ok: true,
    provider: "waha",
    externalId: typeof data.id === "string" ? data.id : undefined,
  };
}

async function sendViaWebhook(payload: WaSendPayload): Promise<WaSendResult> {
  const webhookUrl = process.env.WA_WEBHOOK_URL;
  if (!webhookUrl) {
    return {
      ok: false,
      provider: "webhook",
      error: "WA_WEBHOOK_URL belum dikonfigurasi di .env",
    };
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (process.env.WA_WEBHOOK_SECRET) {
    headers["Authorization"] = `Bearer ${process.env.WA_WEBHOOK_SECRET}`;
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jobId: payload.jobId,
      guestName: payload.guestName,
      phone: payload.phone,
      message: payload.message,
      sentAt: new Date().toISOString(),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return {
      ok: false,
      provider: "webhook",
      error: errText.slice(0, 240) || `HTTP ${res.status}`,
    };
  }

  return { ok: true, provider: "webhook" };
}

export async function sendWhatsAppMessage(
  payload: WaSendPayload
): Promise<WaSendResult> {
  const provider = getConfiguredWaProvider();
  const cleanDigits = payload.phone.replace(/\D/g, "");
  if (!cleanDigits || cleanDigits.length < 8) {
    return {
      ok: false,
      provider,
      error: "Nomor WhatsApp tidak valid atau kosong",
    };
  }
  const normalizedPhone = normalizeWhatsAppNumber(cleanDigits);

  try {
    if (provider === "baileys") {
      return await sendViaBaileysWorker({
        ...payload,
        phone: normalizedPhone,
      });
    }
    if (provider === "fonnte") {
      return await sendViaFonnte(normalizedPhone, payload.message);
    }
    if (provider === "waha") {
      return await sendViaWaha(normalizedPhone, payload.message);
    }
    if (provider === "webhook") {
      return await sendViaWebhook({ ...payload, phone: normalizedPhone });
    }
    // Mock mode for local dev / staging without live WA Gateway credentials
    return {
      ok: true,
      provider: "mock",
      externalId: `mock-${Date.now()}`,
    };
  } catch (err) {
    return {
      ok: false,
      provider,
      error: err instanceof Error ? err.message : "Gagal menghubungi WA Gateway",
    };
  }
}
