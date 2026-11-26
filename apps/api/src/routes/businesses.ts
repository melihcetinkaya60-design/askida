import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { CATEGORIES, type BusinessSummary } from "@askida/shared";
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
} as const;

const listQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  district: z.string().max(60).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function businessRoutes(app: FastifyInstance) {
  // Harita / liste: yakındaki aktif bağış noktaları. Vergi no gibi alanlar asla dönmez.
  app.get("/businesses", async (req, reply) => {
    const q = listQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Geçersiz sorgu" });
    const { category, district, lat, lng, limit } = q.data;

    const rows = await prisma.business.findMany({
      where: { active: true, ...(category && { category }), ...(district && { district }) },
      select: publicSelect,
      take: 500, // pilot ölçeği; büyüyünce PostGIS + sınırlı kutu sorgusu
    });

    let result: BusinessSummary[] = rows;
    if (lat !== undefined && lng !== undefined) {
      result = rows
        .map((b) => ({ ...b, distanceKm: Math.round(haversineKm(lat, lng, b.lat, b.lng) * 10) / 10 }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return { items: result.slice(0, limit) };
  });

  app.get<{ Params: { id: string } }>("/businesses/:id", async (req, reply) => {
    const b = await prisma.business.findFirst({ where: { id: req.params.id, active: true }, select: publicSelect });
    if (!b) return reply.code(404).send({ error: "İşletme bulunamadı" });
    return b;
  });

  // Kapıdaki QR sticker bu adrese gider: aktif bakiye görünür, bağış yapılabilir.
  app.get<{ Params: { slug: string } }>("/q/:slug", async (req, reply) => {
    const b = await prisma.business.findFirst({ where: { qrSlug: req.params.slug, active: true }, select: publicSelect });
    if (!b) return reply.code(404).send({ error: "İşletme bulunamadı" });
    return b;
  });
}
