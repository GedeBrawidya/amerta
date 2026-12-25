import fs from "node:fs/promises";
import path from "node:path";
import { readLocalStore } from "../lib/db/local-store";
import { getAdminLogs, getRawDataBundle } from "../lib/db/repository";

async function main() {
  const [bundle, logs, kvStore] = await Promise.all([
    getRawDataBundle(),
    getAdminLogs(500),
    readLocalStore(),
  ]);

  const backupDir = path.join(process.cwd(), "backups");
  await fs.mkdir(backupDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outPath = path.join(backupDir, `amerta-backup-${stamp}.json`);

  const payload = {
    exportedAt: new Date().toISOString(),
    version: "2.0",
    ...bundle,
    logs,
    client_submissions: kvStore.client_submissions ?? [],
    portfolios: kvStore.portfolios ?? [],
    invitation_wishes: kvStore.invitation_wishes ?? [],
  };

  await fs.writeFile(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(
    `Backup written to ${outPath} (${payload.client_submissions.length} clients, ${payload.products.length} products)`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Backup failed:", err);
  process.exit(1);
});
