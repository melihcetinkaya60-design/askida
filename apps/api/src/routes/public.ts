import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  badgeForUnits,
  type ImpactMapItem,
  type PublicStats,
  type Story,
  type TopBusiness,
} from "@askida/shared";
import { prisma } from "../db.js";
import { istanbulDay, dayPartLabel, storyText } from "../lib/story.js";
import { ttlCache } from "../lib/memory.js";
import { startOfMonthIstanbul } from "../lib/geo.js";
import { now as clockNow } from "../lib/clock.js";
import { activeListingsWhere } from "./businesses.js";

const CACHE_MS = 60_000;
const STORY_MIN_AGE_MS = 2 * 60 * 60 * 1000;

type DistrictAgg = { district: string; donatedUnits: number; usedUnits: number; businessCount: number; latSum: number; lngSum: number };

/** Aktif işletmeler için ilçe bazlı toplamlar: sabit sayıda sorgu, N+1 yok. */
async function loadAggregates() {
  const businesses = await prisma.business.findMany({
    where: { active: true },
    select: { id: true, district: true, lat: true, lng: true, balanceUnits: true },
  });
  const ids = businesses.map((b) => b.id);
  const paid = { businessId: { in: ids }, status: "PAID" as const, pooledFromId: null }; // havuz aktarımı çift sayılmaz
  const [donated, used, listingStock, donors] = await Promise.all([
    prisma.donation.groupBy({ by: ["businessId"], where: paid, _sum: { units: true, amountKurus: true, commissionKurus: true } }),
    prisma.redemption.groupBy({ by: ["businessId"], where: { businessId: { in: ids }, listingId: null }, _count: { _all: true } }),
    prisma.listing.aggregate({ where: { businessId: { in: ids }, ...activeListingsWhere() }, _sum: { quantity: true } }),
    prisma.donation.findMany({ where: { ...paid, donorId: { not: null } }, distinct: ["donorId"], select: { donorId: true } }),
  ]);

  const byBiz = new Map(businesses.map((b) => [b.id, b]));
  const districts = new Map<string, DistrictAgg>();
  for (const b of businesses) {
    const d = districts.get(b.district) ?? { district: b.district, donatedUnits: 0, usedUnits: 0, businessCount: 0, latSum: 0, lngSum: 0 };
    d.businessCount++;
    d.latSum += b.lat;
    d.lngSum += b.lng;
    districts.set(b.district, d);
  }
  let totalAmount = 0, totalCommission = 0, donatedUnits = 0, usedUnits = 0;
  for (const r of donated) {
    const d = districts.get(byBiz.get(r.businessId)!.district)!;
    d.donatedUnits += r._sum.units ?? 0;
    donatedUnits += r._sum.units ?? 0;
    totalAmount += r._sum.amountKurus ?? 0;
    totalCommission += r._sum.commissionKurus ?? 0;
  }
  for (const r of used) {
    districts.get(byBiz.get(r.businessId)!.district)!.usedUnits += r._count._all;
    usedUnits += r._count._all;
  }
  const nowDonatedUnits = businesses.reduce((s, b) => s + b.balanceUnits, 0);
  const nowSurplusUnits = listingStock._sum.quantity ?? 0;
  const nowUnits = nowDonatedUnits + nowSurplusUnits;
  return {
    businesses, districts: [...districts.values()].sort((a, b) => a.district.localeCompare(b.district, "tr")),
    donatedUnits, usedUnits, nowUnits, nowDonatedUnits, nowSurplusUnits, totalAmount, totalCommission, donorCount: donors.length,
  };
}

const loadStats = ttlCache<PublicStats>(CACHE_MS, async () => {
  const a = await loadAggregates();
  return {
    donatedUnits: a.donatedUnits,
    usedUnits: a.usedUnits,
    nowUnits: a.nowUnits,
    nowDonatedUnits: a.nowDonatedUnits,
    nowSurplusUnits: a.nowSurplusUnits,
    totalAmountKurus: a.totalAmount,
    toBusinessKurus: a.totalAmount - a.totalCommission,
    commissionKurus: a.totalCommission,
    businessCount: a.businesses.length,
    donorCount: a.donorCount,
    districts: a.districts.map(({ district, donatedUnits, usedUnits }) => ({ district, donatedUnits, usedUnits })),
    updatedAt: new Date().toISOString(),
  };
});

const loadImpactMap = ttlCache<ImpactMapItem[]>(CACHE_MS, async () => {
  const a = await loadAggregates();
  return a.districts.map((d) => ({
    district: d.district,
    lat: d.latSum / d.businessCount,
    lng: d.lngSum / d.businessCount,
    usedUnits: d.usedUnits,
    donatedUnits: d.donatedUnits,
    businessCount: d.businessCount,
  }));
});

const storiesQuery = z.object({ limit: z.coerce.number().int().min(1).max(30).default(10) });
const topQuery = z.object({ period: z.literal("month").default("month") });

export async function publicRoutes(app: FastifyInstance) {
  app.get("/public/stats", async () => loadStats());
  app.get("/public/impact-map", async () => loadImpactMap());

  // Yalnızca açık rızalı bağışlardan, en az 2 saat önceki kullanımlar; saat gün dilimine yuvarlanır.
  app.get("/public/stories", async (req, reply) => {
    const q = storiesQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Geçersiz sorgu" });
    const now = clockNow();
    const rows = await prisma.redemption.findMany({
      where: {
        createdAt: { lte: new Date(now.getTime() - STORY_MIN_AGE_MS) },
        donation: { storyConsent: true, status: "PAID" },
        business: { active: true },
      },
      orderBy: { createdAt: "desc" },
      take: q.data.limit,
      select: { id: true, createdAt: true, business: { select: { district: true, category: true } } },
    });
    const items: Story[] = rows.map((r) => ({
      id: r.id,
      at: istanbulDay(r.createdAt),
      district: r.business.district,
      category: r.business.category,
      text: storyText(dayPartLabel(r.createdAt, now), r.business.district, r.business.category),
    }));
    return items;
  });

  // Bu ay (İstanbul) en çok askı ulaştıran 10 aktif işletme (bakiyeden yapılan kullanımlar).
  app.get("/public/top-businesses", async (req, reply) => {
    const q = topQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Geçersiz dönem" });
    const grouped = await prisma.redemption.groupBy({
      by: ["businessId"],
      where: { listingId: null, createdAt: { gte: startOfMonthIstanbul() }, business: { active: true } },
      _count: { _all: true },
      orderBy: { _count: { businessId: "desc" } },
      take: 10,
    });
    if (grouped.length === 0) return [] as TopBusiness[];
    const biz = await prisma.business.findMany({
      where: { id: { in: grouped.map((g) => g.businessId) } },
      select: { id: true, name: true, district: true, category: true, qrSlug: true },
    });
    const byId = new Map(biz.map((b) => [b.id, b]));
    const items: TopBusiness[] = grouped.map((g) => {
      const b = byId.get(g.businessId)!;
      const usedUnits = g._count._all;
      return { ...b, usedUnits, badge: badgeForUnits(usedUnits) };
    });
    return items;
  });
}
