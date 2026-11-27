/**
 * Tutarlılık denetimi (varsayılan salt okunur).
 *  - Her PAID bağış: remainingUnits = units − bağlı bakiye kullanımı; havuzla aktarılmışsa 0.
 *  - Her işletme: balanceUnits >= Σ remainingUnits (fark seed bakiyesi olabilir; yalnızca rapor edilir).
 * `--fix` yalnızca Donation.remainingUnits değerini onarır.
 */
import { prisma } from "../db.js";

const fix = process.argv.includes("--fix");

async function main() {
  const [donations, used, pooledOut, businesses, unlinked] = await Promise.all([
    prisma.donation.findMany({
      where: { status: "PAID" },
      select: { id: true, businessId: true, units: true, remainingUnits: true },
    }),
    prisma.redemption.groupBy({ by: ["donationId"], where: { donationId: { not: null } }, _count: { _all: true } }),
    prisma.donation.groupBy({ by: ["pooledFromId"], where: { pooledFromId: { not: null } }, _count: { _all: true } }),
    prisma.business.findMany({ select: { id: true, name: true, balanceUnits: true } }),
    prisma.redemption.groupBy({ by: ["businessId"], where: { donationId: null, listingId: null }, _count: { _all: true } }),
  ]);
  const unlinkedBy = new Map(unlinked.map((u) => [u.businessId, u._count._all]));
  const usedBy = new Map(used.map((u) => [u.donationId!, u._count._all]));
  const pooled = new Set(pooledOut.map((p) => p.pooledFromId!));

  let mismatches = 0;
  const remainingByBiz = new Map<string, number>();
  for (const d of donations) {
    const expected = pooled.has(d.id) ? 0 : Math.max(0, d.units - (usedBy.get(d.id) ?? 0));
    if (d.remainingUnits !== expected) {
      mismatches++;
      console.log(`bağış ${d.id}: remainingUnits=${d.remainingUnits}, beklenen=${expected}${fix ? " → onarılıyor" : ""}`);
      if (fix) await prisma.donation.update({ where: { id: d.id }, data: { remainingUnits: expected } });
    }
    remainingByBiz.set(d.businessId, (remainingByBiz.get(d.businessId) ?? 0) + expected);
  }
  let balanceIssues = 0;
  for (const b of businesses) {
    const sum = remainingByBiz.get(b.id) ?? 0;
    if (b.balanceUnits < sum) {
      // Bağışa bağlanmamış kullanımlar (seed bakiyesi / FIFO öncesi kayıtlar) farkı açıklıyorsa yalnızca bilgi.
      const gap = sum - b.balanceUnits;
      const legacy = unlinkedBy.get(b.id) ?? 0;
      if (gap <= legacy) {
        console.log(`bilgi: ${b.name}: Σ remainingUnits=${sum} > balanceUnits=${b.balanceUnits}; fark ${gap}, bağışa bağlanmamış ${legacy} kullanımla açıklanır`);
      } else {
        balanceIssues++;
        console.log(`işletme ${b.name}: balanceUnits=${b.balanceUnits} < Σ remainingUnits=${sum}, bağlanmamış kullanım=${legacy} (elle incelenmeli)`);
      }
    }
  }
  console.log(`Bağış uyuşmazlığı: ${mismatches}${fix ? " (onarıldı)" : ""}; işletme bakiye uyuşmazlığı: ${balanceIssues}`);
  process.exitCode = !fix && (mismatches || balanceIssues) ? 1 : 0;
}

main().finally(() => prisma.$disconnect());
