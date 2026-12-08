import fs from "node:fs/promises";
import path from "node:path";
import { getAdminLogs, getRawDataBundle } from "../lib/db/repository";

async function main() {
  const [bundle, logs] = await Promise.all([
    getRawDataBundle(),
    getAdminLogs(200),
  ]);

  const backupDir = path.join(process.cwd(), "backups");
  await fs.mkdir(backupDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outPath = path.join(backupDir, `amerta-backup-${stamp}.json`);

  const payload = {
    exportedAt: new Date().toISOString(),
    version: "1.0",
    ...bundle,
    logs,
  };

  await fs.writeFile(outPath, JSON.stringify(payload, null, 2), "utf8");
  console.log(`Backup written to ${outPath}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Backup failed:", err);
  process.exit(1);
});
