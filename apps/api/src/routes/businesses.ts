import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { CATEGORIES, isOpenAt, listingPhase, openingHoursSchema, type OpeningHours, type BusinessStats, type BusinessSummary, type Category } from "@askida/shared";
import { prisma } from "../db.js";
import { haversineKm } from "../lib/geo.js";

const publicSelect = {
  id: true,
  name: true,
  category: true,
  district: true,
  address: true,
  lat: true,
  lng: true,
  unitPriceKurus: true,
  balanceUnits: true,
  qrSlug: true,
  openingHours: true,
} as const;

/** Süresi dolmamış, tükenmemiş ilanlar. */
export function activeListingsWhere(now = new Date()) {
  return {
    active: true,
    quantity: { gt: 0 },
    OR: [{ availableUntil: null }, { availableUntil: { gt: now } }],
  };
}

const listingSelect = {
  id: true,
  title: true,
  category: true,
  quantity: true,
  availableUntil: true,
  discountPriceKurus: true,
  discountMinutes: true,
} as const;

function withListings() {
  return {
    ...publicSelect,
    listings: { where: activeListingsWhere(), select: listingSelect, orderBy: { createdAt: "desc" as const } },
  };
}

type Row = Omit<BusinessSummary, "listings" | "stats" | "openNow"> & {
  openingHours: unknown;
  listings: {
    id: string;
    title: string;
    category: Category;
    quantity: number;
    availableUntil: Date | null;
    discountPriceKurus: number | null;
    discountMinutes: number;
  }[];
};

/**
 * Şeffaflık sayacı: tüm işletmeler için iki toplu sorgu (N+1 yok).
 * donatedUnits = ödenmiş bağış birimleri; usedUnits = bakiyeden (ilan dışı) yapılan kullanım sayısı.
 */
async function loadStats(rows: Row[]): Promise<Map<string, Pick<BusinessStats, "donatedUnits" | "usedUnits">>> {
  const ids = rows.map((r) => r.id);
  const out = new Map<string, Pick<BusinessStats, "donatedUnits" | "usedUnits">>();
  if (ids.length === 0) return out;
  const [donated, used] = await Promise.all([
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
  ]);
  for (const id of ids) out.set(id, { donatedUnits: 0, usedUnits: 0 });
  for (const d of donated) out.get(d.businessId)!.donatedUnits = d._sum.units ?? 0;
  for (const u of used) out.get(u.businessId)!.usedUnits = u._count._all;
  return out;
}

async function toSummaries(rows: Row[]): Promise<BusinessSummary[]> {
  const stats = await loadStats(rows);
  const now = new Date();
  return rows.map((b) => {
    const base = stats.get(b.id)!;
    // Canlı stok: bağış bakiyesi işletmenin kategorisine, ilanlar kendi kategorisine sayılır.
    let nowFood = b.category === "FOOD" ? b.balanceUnits : 0;
    let nowClothing = b.category === "CLOTHING" ? b.balanceUnits : 0;
    let nowSurplus = 0;
    for (const l of b.listings) {
      nowSurplus += l.quantity;
      if (l.category === "FOOD") nowFood += l.quantity;
      else nowClothing += l.quantity;
    }
    // Biçimi bozuk (elle girilmiş) saat verisi "bilinmiyor" sayılır.
    const parsedHours = b.openingHours == null ? null : openingHoursSchema.safeParse(b.openingHours);
    const openNow = parsedHours?.success ? isOpenAt(parsedHours.data as OpeningHours, now) : null;
    const { openingHours: _hours, ...rest } = b;
    return {
      ...rest,
      openNow,
      listings: b.listings.map((l) => ({
        ...l,
        availableUntil: l.availableUntil?.toISOString() ?? null,
        phase: listingPhase(l, now),
      })),
      stats: { ...base, nowFood, nowClothing, nowDonated: b.balanceUnits, nowSurplus },
    };
  });
}

const listQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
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
    const { category, district, lat, lng, limit, openNow, discount } = q.data;

    const rows = await prisma.business.findMany({
      where: { active: true, ...(category && { category }), ...(district && { district }) },
      select: withListings(),
      take: 500, // pilot ölçeği; büyüyünce PostGIS + sınırlı kutu sorgusu
    });

    let result: BusinessSummary[] = await toSummaries(rows);
    // Filtreler limit'ten önce uygulanır. Çalışma saati bilinmeyen işletme "açık" sayılmaz.
    if (openNow === "1") result = result.filter((b) => b.openNow === true);
    if (discount === "1") result = result.filter((b) => b.listings.some((l) => l.phase === "DISCOUNT"));
    if (lat !== undefined && lng !== undefined) {
      result = result
        .map((b) => ({ ...b, distanceKm: Math.round(haversineKm(lat, lng, b.lat, b.lng) * 10) / 10 }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return { items: result.slice(0, limit) };
  });

  app.get<{ Params: { id: string } }>("/businesses/:id", async (req, reply) => {
    const b = await prisma.business.findFirst({ where: { id: req.params.id, active: true }, select: withListings() });
    if (!b) return reply.code(404).send({ error: "İşletme bulunamadı" });
    return (await toSummaries([b]))[0];
  });

  // Kapıdaki QR sticker bu adrese gider: aktif bakiye görünür, bağış yapılabilir.
  app.get<{ Params: { slug: string } }>("/q/:slug", async (req, reply) => {
    const b = await prisma.business.findFirst({ where: { qrSlug: req.params.slug, active: true }, select: withListings() });
    if (!b) return reply.code(404).send({ error: "İşletme bulunamadı" });
    return (await toSummaries([b]))[0];
  });
}
