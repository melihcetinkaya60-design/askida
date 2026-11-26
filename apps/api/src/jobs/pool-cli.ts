import { prisma } from "../db.js";
import { POOL_DAYS_DEFAULT, runPool } from "./pool.js";

// Kullanım: pnpm --filter @askida/api pool:run [--dry-run]   (POOL_DAYS ile süre değiştirilebilir)
const dryRun = process.argv.includes("--dry-run");
const envDays = Number(process.env.POOL_DAYS);
const poolDays = Number.isFinite(envDays) && envDays > 0 ? envDays : POOL_DAYS_DEFAULT;

try {
  const res = await runPool({ dryRun, poolDays });
  console.log(JSON.stringify(res, null, 2));
  console.log(`${dryRun ? "[dry-run] " : ""}incelenen ${res.examined}, aktarılan ${res.transferred}, planlanan ${res.planned}, atlanan ${res.skipped}`);
} finally {
  await prisma.$disconnect();
}
