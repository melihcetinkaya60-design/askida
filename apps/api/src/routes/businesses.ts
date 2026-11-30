import type { FastifyInstance } from "fastify";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  BUSINESS_KINDS,
  BUSINESS_STATUSES,
  CATEGORIES,
  DIET_TAGS,
  isOpenAt,
  listingPhase,
  openingHoursSchema,
  type BusinessStats,
  type BusinessSummary,
  type DietTag,
  type OpeningHours,
} from "@askida/shared";
import { prisma } from "../db.js";
import { haversineKm } from "../lib/geo.js";
import { now } from "../lib/clock.js";
import { computeBusinessStatus } from "../lib/business-status.js";
import { closesAtOf } from "../lib/opening.js";
import { loadResponseScores } from "../lib/response-score.js";

const NEW_BUSINESS_DAYS = 14;
const CANCELLED_VISIBLE_MS = 24 * 60 * 60 * 1000;

/** Süresi dolmamış, tükenmemiş ilanlar. */
export function activeListingsWhere(at: Date = now()) {
  return {
    active: true,
    quantity: { gt: 0 },
    OR: [{ availableUntil: null }, { availableUntil: { gt: at } }],
  };
}

function rowSelect(at: Date) {
  return {
    id: true,
    name: true,
    category: true,
    kind: true,
    joinedAt: true,
    district: true,
    address: true,
    lat: true,
    lng: true,
    unitPriceKurus: true,
    balanceUnits: true,
    qrSlug: true,
    openingHours: true,
    listings: {
      // Canlı ilanlar + son 24 saatte iptal edilenler ("İptal edildi" kartı için).
      where: { OR: [activeListingsWhere(at), { cancelledAt: { gte: new Date(at.getTime() - CANCELLED_VISIBLE_MS) } }] },
      select: {
        id: true,
        title: true,
        category: true,
        quantity: true,
        availableUntil: true,
        discountPriceKurus: true,
        discountMinutes: true,
        dietTags: true,
        sizeInfo: true,
        cancelledAt: true,
        cancelReason: true,
        photoUrl: true,
      },
      orderBy: { createdAt: "desc" as const },
    },
  } satisfies Prisma.BusinessSelect;
}

type Row = Prisma.BusinessGetPayload<{ select: ReturnType<typeof rowSelect> }>;

async function loadRows(where: Prisma.BusinessWhereInput, at: Date, take = 500): Promise<Row[]> {
  return prisma.business.findMany({ where, select: rowSelect(at), take });
}

/** İşletmenin aktif (süresi dolmamış) ayırma sayıları. */
export async function activeHoldCounts(businessIds: string[], at: Date): Promise<Map<string, number>> {
  if (businessIds.length === 0) return new Map();
  const rows = await prisma.hold.groupBy({
    by: ["businessId"],
    where: { businessId: { in: businessIds }, status: "ACTIVE", expiresAt: { gt: at } },
    _count: { _all: true },
  });
  return new Map(rows.map((r) => [r.businessId, r._count._all]));
}

/**
 * Şeffaflık sayacı: tüm işletmeler için toplu sorgular (N+1 yok).
 * donatedUnits = ödenmiş bağış birimleri; usedUnits = bakiyeden (ilan dışı) yapılan kullanım sayısı;
 * everUsed = ilan dahil tüm kullanımlar.
 */
async function loadStats(ids: string[], at: Date) {
  const out = new Map<string, { donatedUnits: number; usedUnits: number; everUsedUnits: number; holds: number }>();
  if (ids.length === 0) return out;
  const [donated, used, everUsed, holds] = await Promise.all([
    prisma.donation.groupBy({
      by: ["businessId"],
      where: { businessId: { in: ids }, status: "PAID" },
      _sum: { units: true },
    }),
    prisma.redemption.groupBy({
      by: ["businessId"],
      where: { businessId: { in: ids }, listingId: null },
      _count: { _all: true },
    }),
    prisma.redemption.groupBy({ by: ["businessId"], where: { businessId: { in: ids } }, _count: { _all: true } }),
    activeHoldCounts(ids, at),
  ]);
  for (const id of ids) out.set(id, { donatedUnits: 0, usedUnits: 0, everUsedUnits: 0, holds: holds.get(id) ?? 0 });
  for (const d of donated) out.get(d.businessId)!.donatedUnits = d._sum.units ?? 0;
  for (const u of used) out.get(u.businessId)!.usedUnits = u._count._all;
  for (const u of everUsed) out.get(u.businessId)!.everUsedUnits = u._count._all;
  return out;
}

export async function toSummaries(rows: Row[], at: Date = now()): Promise<BusinessSummary[]> {
  const ids = rows.map((r) => r.id);
  const [stats, scores] = await Promise.all([loadStats(ids, at), loadResponseScores(ids, at)]);
  return rows.map((b) => {
    const s = stats.get(b.id)!;
    const listings = b.listings.map((l) => {
      const cancelled = l.cancelledAt != null;
      return {
        id: l.id,
        title: l.title,
        category: l.category,
        // İptal edilen ilanın adedi sayılmaz (iki kez saymayı önler).
        quantity: cancelled ? 0 : l.quantity,
        availableUntil: l.availableUntil?.toISOString() ?? null,
        discountPriceKurus: l.discountPriceKurus,
        discountMinutes: l.discountMinutes,
        phase: listingPhase(l, at),
        dietTags: l.dietTags.filter((t): t is DietTag => (DIET_TAGS as readonly string[]).includes(t)),
        sizeInfo: l.sizeInfo,
        cancelled,
        cancelReason: cancelled ? l.cancelReason : null,
        photoUrl: l.photoUrl,
      };
    });
    // Canlı stok: bağış bakiyesi işletmenin kategorisine, ilanlar kendi kategorisine sayılır.
    let nowFood = b.category === "FOOD" ? b.balanceUnits : 0;
    let nowClothing = b.category === "CLOTHING" ? b.balanceUnits : 0;
    let nowSurplus = 0;
    for (const l of listings) {
      nowSurplus += l.quantity;
      if (l.category === "FOOD") nowFood += l.quantity;
      else nowClothing += l.quantity;
    }
    // Biçimi bozuk (elle girilmiş) saat verisi "bilinmiyor" sayılır.
    const parsedHours = b.openingHours == null ? null : openingHoursSchema.safeParse(b.openingHours);
    const hours = parsedHours?.success ? (parsedHours.data as OpeningHours) : null;
    const openNow = hours ? isOpenAt(hours, at) : null;
    const closesAt = hours && openNow ? closesAtOf(hours, at)?.toISOString() ?? null : null;
    const availableNow = Math.max(0, b.balanceUnits + nowSurplus - s.holds);
    const stats2: BusinessStats = {
      donatedUnits: s.donatedUnits,
      usedUnits: s.usedUnits,
      nowFood,
      nowClothing,
      nowDonated: b.balanceUnits,
      nowSurplus,
    };
    return {
      id: b.id,
      name: b.name,
      category: b.category,
      district: b.district,
      address: b.address,
      lat: b.lat,
      lng: b.lng,
      unitPriceKurus: b.unitPriceKurus,
      balanceUnits: b.balanceUnits,
      qrSlug: b.qrSlug,
      openNow,
      kind: b.kind,
      isNew: b.joinedAt.getTime() >= at.getTime() - NEW_BUSINESS_DAYS * 86_400_000,
      status: computeBusinessStatus({ openNow, availableNow, listings }),
      closesAt,
      availableNow,
      everUsedUnits: s.everUsedUnits,
      responseScore: scores.get(b.id) ?? null,
      listings,
      stats: stats2,
    };
  });
}

/** Aynı kategoride, şu an açık ve stoku olan en yakın işletmeler (tükenen/kapalı olanlar hariç). */
export async function alternativesFor(businessId: string, limit = 3, at: Date = now()): Promise<BusinessSummary[]> {
  const origin = await prisma.business.findFirst({
    where: { id: businessId, active: true },
    select: { category: true, lat: true, lng: true },
  });
  if (!origin) return [];
  const rows = await loadRows({ active: true, category: origin.category, id: { not: businessId } }, at);
  const summaries = await toSummaries(rows, at);
  return summaries
    .filter((b) => b.status !== "CLOSED" && b.status !== "SOLD_OUT")
    .map((b) => ({ ...b, distanceKm: Math.round(haversineKm(origin.lat, origin.lng, b.lat, b.lng) * 10) / 10 }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

const listQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  kind: z.enum(BUSINESS_KINDS).optional(),
  diet: z.enum(DIET_TAGS).optional(),
  status: z.enum(BUSINESS_STATUSES).optional(),
  district: z.string().max(60).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  openNow: z.enum(["1", "0"]).optional(),
  discount: z.enum(["1", "0"]).optional(),
});

export async function businessRoutes(app: FastifyInstance) {
  // Harita / liste: yakındaki aktif bağış noktaları. Vergi no gibi alanlar asla dönmez.
  app.get("/businesses", async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Geçersiz sorgu" });
    const { category, kind, diet, status, district, lat, lng, limit, openNow, discount } = q.data;
    const at = now();

    const rows = await loadRows(
      { active: true, ...(category && { category }), ...(kind && { kind }), ...(district && { district }) },
      at,
    ); // pilot ölçeği (take 500); büyüyünce PostGIS + sınırlı kutu sorgusu

    let result: BusinessSummary[] = await toSummaries(rows, at);
    // Filtreler limit'ten önce uygulanır. Çalışma saati bilinmeyen işletme "açık" sayılmaz.
    if (openNow === "1") result = result.filter((b) => b.openNow === true);
    if (discount === "1") result = result.filter((b) => b.listings.some((l) => !l.cancelled && l.phase === "DISCOUNT"));
    if (diet) result = result.filter((b) => b.listings.some((l) => !l.cancelled && l.dietTags.includes(diet)));
    if (status) result = result.filter((b) => b.status === status);
    if (lat !== undefined && lng !== undefined) {
      result = result
        .map((b) => ({ ...b, distanceKm: Math.round(haversineKm(lat, lng, b.lat, b.lng) * 10) / 10 }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return { items: result.slice(0, limit) };
  });

  app.get<{ Params: { id: string } }>("/businesses/:id", async (req, reply) => {
    const at = now();
    const [b] = await loadRows({ id: req.params.id, active: true }, at, 1);
    if (!b) return reply.code(404).send({ error: "İşletme bulunamadı" });
    return (await toSummaries([b], at))[0];
  });

  // Tükenen / kapalı / iptal edilen işletme için en yakın 3 alternatif.
  app.get<{ Params: { id: string } }>("/businesses/:id/alternatives", async (req, reply) => {
    const exists = await prisma.business.findFirst({ where: { id: req.params.id, active: true }, select: { id: true } });
    if (!exists) return reply.code(404).send({ error: "İşletme bulunamadı" });
    return { items: await alternativesFor(req.params.id) };
  });

  // Kapıdaki QR sticker bu adrese gider: aktif bakiye görünür, bağış yapılabilir.
  app.get<{ Params: { slug: string } }>("/q/:slug", async (req, reply) => {
    const at = now();
    const [b] = await loadRows({ qrSlug: req.params.slug, active: true }, at, 1);
    if (!b) return reply.code(404).send({ error: "İşletme bulunamadı" });
    return (await toSummaries([b], at))[0];
  });
}
