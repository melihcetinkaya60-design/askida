import type { FastifyBaseLogger } from "fastify";
import { Prisma } from "@prisma/client";
import { BADGE_KEYS, type Badge, type BadgeKey } from "@askida/shared";
import { prisma } from "../db.js";
import { now } from "./clock.js";
import { notifyUser } from "./notify.js";

export type BadgeStats = {
  /** Havuz aktarımı olmayan ödenmiş bağış sayısı. */
  donations: number;
  /** Bağışlarından ihtiyaç sahibine ulaşan birim. */
  reached: number;
  clothingDonations: number;
  /** En çok bağış yapılan ilçedeki bağış sayısı. */
  maxDistrictDonations: number;
  /** Bağış yapılan farklı ay sayısı (İstanbul). */
  donationMonths: number;
  /** Aktarım izni açık bağış sayısı. */
  poolConsentDonations: number;
};

const DEFS: { key: BadgeKey; title: string; description: string; target: number; value: (s: BadgeStats) => number }[] = [
  { key: "FIRST", title: "İlk askı", description: "İlk askını bıraktın.", target: 1, value: (s) => s.donations },
  { key: "REACHED_10", title: "10 kişiye ulaştı", description: "Bağışların 10 kişiye ulaştı.", target: 10, value: (s) => s.reached },
  { key: "REACHED_50", title: "50 kişiye ulaştı", description: "Bağışların 50 kişiye ulaştı.", target: 50, value: (s) => s.reached },
  { key: "WINTER_COAT", title: "Kış montu", description: "Bir giyim bağışı yaptın.", target: 1, value: (s) => s.clothingDonations },
  { key: "NEIGHBOR_FRIEND", title: "Mahalle dostu", description: "Aynı ilçede 5 bağış yaptın.", target: 5, value: (s) => s.maxDistrictDonations },
  { key: "LOYAL_DONOR", title: "Sadık bağışçı", description: "3 farklı ayda bağış yaptın.", target: 3, value: (s) => s.donationMonths },
  { key: "POOL_HERO", title: "Havuz kahramanı", description: "Aktarım izni açık 10 bağış yaptın.", target: 10, value: (s) => s.poolConsentDonations },
];

/** Saf kural: istatistik + kayıtlı kazanım tarihlerinden rozet listesi. */
export function evaluateBadges(stats: BadgeStats, earnedAt: Map<string, Date> = new Map()): Badge[] {
  return DEFS.map((d) => {
    const current = Math.min(d.value(stats), d.target);
    const earned = d.value(stats) >= d.target;
    const at = earnedAt.get(d.key);
    return {
      key: d.key,
      title: d.title,
      description: d.description,
      earned,
      ...(earned && at && { earnedAt: at.toISOString() }),
      progress: { current, target: d.target },
    };
  });
}

/** Toplu sorgularla rozet istatistikleri (bağış listesi çekilmez). */
export async function loadBadgeStats(userId: string): Promise<BadgeStats> {
  const own = { donorId: userId, status: "PAID" as const, pooledFromId: null };
  const [donations, clothing, poolConsent, perBusiness, reached, months] = await Promise.all([
    prisma.donation.count({ where: own }),
    prisma.donation.count({ where: { ...own, business: { category: "CLOTHING" } } }),
    prisma.donation.count({ where: { ...own, poolConsent: true } }),
    prisma.donation.groupBy({ by: ["businessId"], where: own, _count: { _all: true } }),
    prisma.redemption.count({ where: { donation: { donorId: userId } } }),
    prisma.$queryRaw<{ n: number }[]>(Prisma.sql`
      SELECT COUNT(DISTINCT to_char("createdAt" AT TIME ZONE 'Europe/Istanbul', 'YYYY-MM'))::int AS n
      FROM "Donation" WHERE "donorId" = ${userId} AND "status" = 'PAID' AND "pooledFromId" IS NULL`),
  ]);
  const biz = perBusiness.length
    ? await prisma.business.findMany({ where: { id: { in: perBusiness.map((p) => p.businessId) } }, select: { id: true, district: true } })
    : [];
  const districtOf = new Map(biz.map((b) => [b.id, b.district]));
  const perDistrict = new Map<string, number>();
  for (const p of perBusiness) {
    const d = districtOf.get(p.businessId);
    if (d) perDistrict.set(d, (perDistrict.get(d) ?? 0) + p._count._all);
  }
  return {
    donations,
    reached,
    clothingDonations: clothing,
    maxDistrictDonations: Math.max(0, ...perDistrict.values()),
    donationMonths: months[0]?.n ?? 0,
    poolConsentDonations: poolConsent,
  };
}

/**
 * Kazanılmış ama kayıtlı olmayan rozetleri kaydeder (UserBadge benzersiz: idempotent) ve yalnızca
 * gerçekten yeni eklenenler için BADGE bildirimi üretir. Yeni anahtarları döner.
 */
export async function syncBadges(userId: string, opts: { notify?: boolean; at?: Date } = {}): Promise<BadgeKey[]> {
  const at = opts.at ?? now();
  const [stats, rows] = await Promise.all([loadBadgeStats(userId), prisma.userBadge.findMany({ where: { userId }, select: { key: true } })]);
  const have = new Set(rows.map((r) => r.key));
  const fresh: BadgeKey[] = [];
  for (const b of evaluateBadges(stats)) {
    if (!b.earned || have.has(b.key)) continue;
    try {
      await prisma.userBadge.create({ data: { userId, key: b.key, earnedAt: at } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue; // eşzamanlı istek zaten kaydetti
      throw err;
    }
    fresh.push(b.key);
    if (opts.notify !== false) {
      await notifyUser(prisma, {
        userId,
        type: "BADGE",
        title: `Yeni rozet: ${b.title}`,
        body: b.description,
        data: { badge: b.key },
      }, at);
    }
  }
  return fresh;
}

/** Ana işlemi bozmaz: rozet hesabı hata verirse yalnızca loglanır. */
export async function syncBadgesSafe(userId: string | null | undefined, log: FastifyBaseLogger): Promise<void> {
  if (!userId) return;
  try {
    await syncBadges(userId);
  } catch (err) {
    log.error({ err }, "rozet hesaplanamadı");
  }
}

export { BADGE_KEYS };
