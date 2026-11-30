import { Prisma } from "@prisma/client";
import { locativeTr, type Category } from "@askida/shared";
import { prisma } from "../db.js";
import { haversineKm } from "../lib/geo.js";
import { now as clockNow } from "../lib/clock.js";
import { notifyMany, type NotifyInput } from "../lib/notify.js";
import { SERIALIZABLE, isUniqueViolation, withSerializableRetry } from "../lib/tx.js";

export const POOL_DAYS_DEFAULT = 30;
export const POOL_RADIUS_KM = 3;
const DAY_MS = 86_400_000;

// ---- Saf yardımcılar (veritabanına dokunmaz; test edilir) ----

export type PoolDonation = {
  status: "PENDING" | "PAID" | "FAILED";
  remainingUnits: number;
  poolConsent: boolean;
  paidAt: Date | null;
  /** Kaynak işletmede son poolDays içindeki kullanım sayısı. */
  businessRecentUsage: number;
};

/** Havuza girebilir mi: ödenmiş, kalanı var, izin var, yeterince eski ve işletmede yakın zamanda kullanım yok. */
export function isEligibleForPool(d: PoolDonation, now: Date, poolDays = POOL_DAYS_DEFAULT): boolean {
  if (d.status !== "PAID" || d.remainingUnits <= 0 || !d.poolConsent || !d.paidAt) return false;
  if (d.paidAt.getTime() > now.getTime() - poolDays * DAY_MS) return false;
  return d.businessRecentUsage === 0;
}

export type PoolBusiness = {
  id: string;
  category: Category;
  active: boolean;
  lat: number;
  lng: number;
  unitPriceKurus: number;
  /** Son poolDays içindeki kullanım sayısı. */
  recentUsage: number;
};

/**
 * Hedef: aynı kategoride, aktif, radiusKm içindeki işletmelerden son dönemde en çok kullanımı olan
 * (eşitlikte en yakın, sonra id). Kullanımı olmayan işletme "ihtiyacı yoğun" sayılmaz; uygun yoksa null.
 */
export function chooseTarget(
  source: Pick<PoolBusiness, "id" | "category" | "lat" | "lng">,
  candidates: PoolBusiness[],
  radiusKm = POOL_RADIUS_KM,
): (PoolBusiness & { distanceKm: number }) | null {
  const near = candidates
    .filter((c) => c.id !== source.id && c.active && c.category === source.category && c.recentUsage > 0)
    .map((c) => ({ ...c, distanceKm: haversineKm(source.lat, source.lng, c.lat, c.lng) }))
    .filter((c) => c.distanceKm <= radiusKm);
  near.sort((a, b) => b.recentUsage - a.recentUsage || a.distanceKm - b.distanceKm || a.id.localeCompare(b.id));
  return near[0] ?? null;
}

/** Kalan birimlerin değeri (kuruş, aşağı yuvarlanır): remainingUnits × (amountKurus / units). */
export function remainingValueKurus(d: { units: number; amountKurus: number; remainingUnits: number }): number {
  return Math.floor((d.remainingUnits * d.amountKurus) / d.units);
}

/** Değeri hedef birim fiyatına böl: tam birim + artan kuruş. */
export function convertToUnits(valueKurus: number, targetUnitPriceKurus: number): { units: number; remainderKurus: number } {
  const units = Math.floor(valueKurus / targetUnitPriceKurus);
  return { units, remainderKurus: valueKurus - units * targetUnitPriceKurus };
}

// ---- Çalıştırıcı ----

/** İşlemi geri alıp bağışı atlatan beklenen durum. */
class PoolSkip extends Error {}

export type PoolOutcome =
  | { donationId: string; status: "transferred"; fromBusiness: string; toBusiness: string; sourceUnits: number; targetUnits: number; remainderKurus: number }
  | { donationId: string; status: "planned"; fromBusiness: string; toBusiness: string; sourceUnits: number; targetUnits: number; remainderKurus: number }
  | { donationId: string; status: "skipped"; reason: string };

export type PoolResult = { dryRun: boolean; poolDays: number; examined: number; transferred: number; planned: number; skipped: number; outcomes: PoolOutcome[] };

export async function runPool(opts: {
  dryRun?: boolean;
  now?: Date;
  poolDays?: number;
  /** Yalnızca bu bağışları incele (testler gerçek verilere dokunmasın diye). */
  onlyDonationIds?: string[];
} = {}): Promise<PoolResult> {
  const dryRun = opts.dryRun ?? false;
  const now = opts.now ?? clockNow();
  const poolDays = opts.poolDays ?? POOL_DAYS_DEFAULT;
  const since = new Date(now.getTime() - poolDays * DAY_MS);

  const donations = await prisma.donation.findMany({
    where: {
      status: "PAID",
      remainingUnits: { gt: 0 },
      poolConsent: true,
      paidAt: { lte: since },
      ...(opts.onlyDonationIds && { id: { in: opts.onlyDonationIds } }),
    },
    orderBy: [{ paidAt: "asc" }, { id: "asc" }],
    include: { business: true },
  });

  const usageRows = await prisma.redemption.groupBy({
    by: ["businessId"],
    where: { createdAt: { gt: since, lte: now } },
    _count: { _all: true },
  });
  const usage = new Map(usageRows.map((r) => [r.businessId, r._count._all]));
  const businesses = await prisma.business.findMany({ where: { active: true } });
  const candidates: PoolBusiness[] = businesses.map((b) => ({
    id: b.id,
    category: b.category,
    active: b.active,
    lat: b.lat,
    lng: b.lng,
    unitPriceKurus: b.unitPriceKurus,
    recentUsage: usage.get(b.id) ?? 0,
  }));

  const outcomes: PoolOutcome[] = [];
  for (const d of donations) {
    const skip = (reason: string) => outcomes.push({ donationId: d.id, status: "skipped", reason });
    if (!isEligibleForPool({ ...d, businessRecentUsage: usage.get(d.businessId) ?? 0 }, now, poolDays)) {
      skip("uygun değil (işletmede yakın zamanda kullanım var)");
      continue;
    }
    const target = chooseTarget(d.business, candidates);
    if (!target) {
      skip("yakında uygun hedef işletme yok");
      continue;
    }
    const conv = convertToUnits(remainingValueKurus(d), target.unitPriceKurus);
    if (conv.units < 1) {
      skip("değer hedefin bir birim fiyatına yetmiyor");
      continue;
    }
    const targetBusiness = businesses.find((b) => b.id === target.id)!;
    const plan = {
      donationId: d.id,
      fromBusiness: d.business.name,
      toBusiness: targetBusiness.name,
      sourceUnits: d.remainingUnits,
      targetUnits: conv.units,
      remainderKurus: conv.remainderKurus,
    };
    if (dryRun) {
      outcomes.push({ ...plan, status: "planned" });
      continue;
    }
    try {
      const done = await withSerializableRetry(() => transfer(d.id, target.id, targetBusiness.name, targetBusiness.unitPriceKurus));
      outcomes.push(done ? { ...plan, status: "transferred", ...done } : { donationId: d.id, status: "skipped", reason: "zaten aktarılmış ya da bu sırada kullanıldı" });
    } catch (err) {
      if (isUniqueViolation(err)) skip("zaten aktarılmış");
      else if (err instanceof PoolSkip) skip(err.message);
      else throw err;
    }
  }

  return {
    dryRun,
    poolDays,
    examined: donations.length,
    transferred: outcomes.filter((o) => o.status === "transferred").length,
    planned: outcomes.filter((o) => o.status === "planned").length,
    skipped: outcomes.filter((o) => o.status === "skipped").length,
    outcomes,
  };
}

/**
 * Tek işlemde aktarım. Kaynak bağış koşullu sıfırlanır (eşzamanlı kullanım/ikinci koşu varsa 0 etkilenir → atlanır);
 * idempotencyKey "pool-<id>" benzersizliği ikinci aktarımı veritabanı düzeyinde de engeller.
 */
async function transfer(donationId: string, targetId: string, targetName: string, targetUnitPrice: number) {
  return prisma.$transaction(async (tx) => {
    const d = await tx.donation.findUnique({ where: { id: donationId }, include: { business: true } });
    if (!d || d.status !== "PAID" || d.remainingUnits <= 0) return null;
    const conv = convertToUnits(remainingValueKurus(d), targetUnitPrice);
    if (conv.units < 1) return null;
    const moved = d.remainingUnits;

    const zeroed = await tx.donation.updateMany({
      where: { id: d.id, remainingUnits: moved },
      data: { remainingUnits: 0 },
    });
    if (zeroed.count === 0) return null;

    // Değişmez: kaynak balanceUnits, Σ remainingUnits ile birlikte azalır (CHECK >= 0 son güvence).
    const dec = await tx.business.updateMany({
      where: { id: d.businessId, balanceUnits: { gte: moved } },
      data: { balanceUnits: { decrement: moved } },
    });
    if (dec.count === 0) throw new PoolSkip("kaynak işletme bakiyesi tutarsız");

    await tx.donation.create({
      data: {
        donorId: d.donorId,
        businessId: targetId,
        units: conv.units,
        amountKurus: conv.units * targetUnitPrice,
        commissionKurus: 0,
        status: "PAID",
        paymentProvider: "pool",
        idempotencyKey: `pool-${d.id}`,
        paidAt: new Date(),
        remainingUnits: conv.units,
        poolConsent: d.poolConsent,
        pooledFromId: d.id,
        pooledRemainderKurus: conv.remainderKurus,
      },
    });
    await tx.business.update({ where: { id: targetId }, data: { balanceUnits: { increment: conv.units } } });

    const owners = await tx.user.findMany({
      where: { businessId: { in: [d.businessId, targetId] }, role: "BUSINESS_OWNER" },
      select: { id: true, businessId: true },
    });
    const meta = { donationId: d.id, fromBusinessId: d.businessId, toBusinessId: targetId };
    const notes: NotifyInput[] = [];
    if (d.donorId) {
      notes.push({
        userId: d.donorId,
        type: "POOL_TRANSFER",
        title: "Bağışın aktarıldı",
        body: `${locativeTr(d.business.name)}ki kullanılmayan ${moved} askın, ihtiyacın daha yoğun olduğu ${targetName}'e aktarıldı.`,
        data: meta,
      });
    }
    for (const o of owners) {
      if (o.businessId === d.businessId) {
        notes.push({ userId: o.id, type: "POOL_OUT", title: "Askı bakiyesi aktarıldı", body: `${moved} kullanılmayan askı, ihtiyacın daha yoğun olduğu ${targetName}'e aktarıldı.`, data: meta });
      } else {
        notes.push({ userId: o.id, type: "POOL_IN", title: "Havuzdan askı geldi", body: `${d.business.name}'tan ${conv.units} askı bakiyesi işletmenize aktarıldı.`, data: meta });
      }
    }
    await notifyMany(tx, notes);
    return { sourceUnits: moved, targetUnits: conv.units, remainderKurus: conv.remainderKurus, fromBusiness: d.business.name, toBusiness: targetName };
  }, SERIALIZABLE);
}
