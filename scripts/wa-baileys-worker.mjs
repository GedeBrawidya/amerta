/**
 * Standalone Baileys HTTP Bridge Worker (for VPS deployment — 100% gratis & open-source).
 *
 * Cara menjalankan di VPS:
 *   1. Install dependency (khusus di VPS, tidak perlu masuk bundle Vercel):
 *      npm install --no-save @whiskeysockets/baileys qrcode-terminal pino
 *   2. Set environment variable:
 *      export BAILEYS_WORKER_PORT=3105
 *      export BAILEYS_WORKER_SECRET=rahasia-panjang-anda
 *   3. Jalankan worker:
 *      node scripts/wa-baileys-worker.mjs
 *   4. Scan QR code yang muncul di terminal dengan WhatsApp.
 *   5. Set di .env Next.js / Vercel:
 *      WA_PROVIDER=baileys
 *      BAILEYS_WORKER_URL=http://<ip-vps-atau-domain>:3105
 *      BAILEYS_WORKER_SECRET=rahasia-panjang-anda
 */

import http from "node:http";
import path from "node:path";

const PORT = Number(process.env.BAILEYS_WORKER_PORT || 3105);
const SECRET = process.env.BAILEYS_WORKER_SECRET || "";
const AUTH_DIR =
  process.env.BAILEYS_AUTH_DIR || path.join(process.cwd(), ".baileys-auth");

async function main() {
  let baileys;
  let qrcode;
  let pino;

  try {
    baileys = await import("@whiskeysockets/baileys");
    qrcode = (await import("qrcode-terminal")).default;
    pino = (await import("pino")).default;
  } catch {
    console.error(
      "Dependency belum terpasang. Jalankan di VPS:\n  npm install --no-save @whiskeysockets/baileys qrcode-terminal pino"
    );
    process.exit(1);
  }

  const {
    default: makeWASocket,
    useMultiFileAuthState: loadMultiFileAuthState,
    DisconnectReason,
  } = baileys;

  let sock = null;
  let connected = false;

  async function startSocket() {
    const { state, saveCreds } = await loadMultiFileAuthState(AUTH_DIR);
    sock = makeWASocket({
      auth: state,
      logger: pino({ level: "silent" }),
      printQRInTerminal: false,
    });

    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;
      if (qr) {
        console.log("\nScan QR Code ini di WhatsApp (Perangkat Tertaut):");
        qrcode.generate(qr, { small: true });
      }
      if (connection === "open") {
        connected = true;
        console.log("[baileys-worker] WhatsApp terhubung!");
      }
      if (connection === "close") {
        connected = false;
        const statusCode =
          lastDisconnect?.error?.output?.statusCode ?? 0;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
        console.warn(
          `[baileys-worker] Koneksi terputus (code=${statusCode}). Reconnect: ${shouldReconnect}`
        );
        if (shouldReconnect) {
          setTimeout(startSocket, 3000);
        }
      }
    });
  }

  await startSocket();

  const server = http.createServer((req, res) => {
    const sendJson = (code, data) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };

    if (req.method === "GET" && req.url === "/health") {
      return sendJson(200, { ok: true, connected });
    }

    if (req.method !== "POST" || req.url !== "/send") {
      return sendJson(404, { ok: false, error: "Not found" });
    }

    if (SECRET) {
      const auth = req.headers.authorization || "";
      if (auth !== `Bearer ${SECRET}`) {
        return sendJson(401, { ok: false, error: "Unauthorized" });
      }
    }

    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) req.destroy();
    });

    req.on("end", async () => {
      try {
        const body = JSON.parse(raw || "{}");
        const digits = String(body.phone || "").replace(/\D/g, "");
        const message = String(body.message || "").trim();

        if (!digits || !message) {
          return sendJson(400, {
            ok: false,
            error: "phone dan message wajib diisi.",
          });
        }
        if (!connected || !sock) {
          return sendJson(503, {
            ok: false,
            error: "WhatsApp belum terhubung. Scan QR di terminal VPS.",
          });
        }

        const jid = `${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}@s.whatsapp.net`;
        const sent = await sock.sendMessage(jid, { text: message });
        return sendJson(200, {
          ok: true,
          id: sent?.key?.id || `baileys-${Date.now()}`,
        });
      } catch (err) {
        return sendJson(500, {
          ok: false,
          error: err instanceof Error ? err.message : "Internal error",
        });
      }
    });
  });

  server.listen(PORT, () => {
    console.log(`[baileys-worker] HTTP bridge aktif di port ${PORT}`);
  });
}

main().catch((err) => {
  console.error("[baileys-worker] Fatal error:", err);
  process.exit(1);
});
