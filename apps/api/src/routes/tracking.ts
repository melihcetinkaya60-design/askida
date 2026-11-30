import { randomInt } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  markNotificationsReadSchema,
  type CertificatePublic,
  type ImpactSummary,
  type ImpactResponse,
  type MonthlyReport,
  type MonthlySummary,
  type NotificationItem,
  type NotificationsResponse,
} from "@askida/shared";
import { prisma } from "../db.js";
import { isUniqueViolation } from "../lib/tx.js";
import { now } from "../lib/clock.js";
import { startOfMonthIstanbul, startOfNextMonthIstanbul, startOfTodayIstanbul } from "../lib/geo.js";

/** Karışabilecek karakterler (0/O, 1/I/L) çıkarıldı. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function certificateCode(length = 10): string {
  let out = "";
  for (let i = 0; i < length; i++) out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return out;
}

/** "Ayşe Tekin" → "Ayşe T." (e-posta/telefon asla yok). */
export function displayNameOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Gönüllü";
  if (parts.length === 1) return parts[0]!;
  const last = parts[parts.length - 1]!;
  return `${parts[0]} ${last.charAt(0).toLocaleUpperCase("tr-TR")}.`;
}

const toPublicCert = (c: {
  code: string;
  displayName: string;
  totalUnits: number;
  usedUnits: number;
  districts: string[];
  issuedAt: Date;
  revokedAt?: Date | null;
}): CertificatePublic => ({
  code: c.code,
  displayName: c.displayName,
  totalUnits: c.totalUnits,
  usedUnits: c.usedUnits,
  districts: c.districts,
  issuedAt: c.issuedAt.toISOString(),
  ...(c.revokedAt && { revoked: true }),
});

const monthQuery = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() });

async function buildMonthlySummary(donorId: string, monthParam?: string): Promise<MonthlySummary> {
  const month = monthParam ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(now()).slice(0, 7);
  const range = { gte: startOfMonthIstanbul(undefined, month), lt: startOfNextMonthIstanbul(month) };
  // Havuz aktarımı kayıtları aynı bağışın devamıdır; çift sayılmaz.
  const donationWhere = { donorId, status: "PAID" as const, pooledFromId: null, createdAt: range };
  const [perBusiness, sums, usedUnits] = await Promise.all([
    prisma.donation.groupBy({ by: ["businessId"], where: donationWhere, _sum: { units: true } }),
    prisma.donation.aggregate({ where: donationWhere, _sum: { units: true, amountKurus: true, commissionKurus: true } }),
    prisma.redemption.count({ where: { donation: { donorId }, createdAt: range } }),
  ]);
  const biz = await prisma.business.findMany({
    where: { id: { in: perBusiness.map((p) => p.businessId) } },
    select: { id: true, name: true, district: true, lat: true, lng: true },
  });
  const byId = new Map(biz.map((b) => [b.id, b]));
  const businesses = perBusiness
    .map((p) => ({ name: byId.get(p.businessId)!.name, district: byId.get(p.businessId)!.district, units: p._sum.units ?? 0 }))
    .sort((a, b) => b.units - a.units);
  // Mahalle haritası: ilçe başına bağış yapılan işletmelerin ortalama konumu ve birim toplamı.
  const map = new Map<string, { latSum: number; lngSum: number; n: number; units: number }>();
  for (const p of perBusiness) {
    const b = byId.get(p.businessId)!;
    const d = map.get(b.district) ?? { latSum: 0, lngSum: 0, n: 0, units: 0 };
    d.latSum += b.lat;
    d.lngSum += b.lng;
    d.n++;
    d.units += p._sum.units ?? 0;
    map.set(b.district, d);
  }
  return {
    month,
    donatedUnits: sums._sum.units ?? 0,
    usedUnits,
    amountKurus: sums._sum.amountKurus ?? 0,
    commissionKurus: sums._sum.commissionKurus ?? 0,
    districts: [...new Set(businesses.map((b) => b.district))].sort((a, b) => a.localeCompare(b, "tr")),
    businesses,
    districtsMap: [...map.entries()]
      .map(([district, d]) => ({ district, lat: d.latSum / d.n, lng: d.lngSum / d.n, units: d.units }))
      .sort((a, b) => b.units - a.units),
  };
}

export async function trackingRoutes(app: FastifyInstance) {
  // "Bağışım nerede": bağışçının birimlerinin ulaştığı anlar (ihtiyaç sahibi bilgisi yok).
  app.get("/me/impact", { preHandler: app.authenticate }, async (req) => {
    const donorId = req.user.sub;
    const where = { donation: { donorId } };
    const [rows, usedUnits, total] = await Promise.all([
      prisma.redemption.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { createdAt: true, business: { select: { name: true, district: true, category: true } } },
      }),
      prisma.redemption.count({ where }),
      // Havuzdan gelen kayıtlar aynı bağışın devamı: toplama çift sayılmaz.
      prisma.donation.aggregate({ where: { donorId, status: "PAID", pooledFromId: null }, _sum: { units: true } }),
    ]);
    const res: ImpactResponse = {
      items: rows.map((r) => ({
        at: r.createdAt.toISOString(),
        district: r.business.district,
        businessName: r.business.name,
        category: r.business.category,
      })),
      usedUnits,
      totalUnits: total._sum.units ?? 0,
    };
    return res;
  });

  // Ana sayfa etki satırı: "Bıraktığın 2 porsiyon bugün Fatih'te ulaştı · bu ay 14 kişi".
  app.get("/me/impact-summary", { preHandler: app.authenticate }, async (req) => {
    const donorId = req.user.sub;
    const at = now();
    const [thisMonthUsed, last] = await Promise.all([
      prisma.redemption.count({ where: { donation: { donorId }, createdAt: { gte: startOfMonthIstanbul(at), lte: at } } }),
      prisma.redemption.findFirst({
        where: { donation: { donorId } },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true, business: { select: { district: true } } },
      }),
    ]);
    let lastUsedUnits = 0;
    if (last) {
      const dayStart = startOfTodayIstanbul(last.createdAt);
      lastUsedUnits = await prisma.redemption.count({
        where: {
          donation: { donorId },
          business: { district: last.business.district },
          createdAt: { gte: dayStart, lt: new Date(dayStart.getTime() + 24 * 60 * 60 * 1000) },
        },
      });
    }
    const res: ImpactSummary = {
      thisMonthUsed,
      lastUsedAt: last?.createdAt.toISOString() ?? null,
      lastDistrict: last?.business.district ?? null,
      lastUsedUnits,
    };
    return res;
  });

  // Aylık etki raporu (İstanbul ayı): bağışçının bağışları ve ulaşan birimleri; ihtiyaç sahibi bilgisi yok.
  app.get("/me/report", { preHandler: app.authenticate }, async (req, reply) => {
    const q = monthQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Ay YYYY-MM biçiminde olmalı" });
    const { districtsMap: _omit, ...report } = await buildMonthlySummary(req.user.sub, q.data.month);
    return report satisfies MonthlyReport;
  });

  // Mobil aylık özet: /me/report + mahalle haritası (ilçe daireleri).
  app.get("/me/monthly-summary", { preHandler: app.authenticate }, async (req, reply) => {
    const q = monthQuery.safeParse(req.query);
    if (!q.success) return reply.code(400).send({ error: "Ay YYYY-MM biçiminde olmalı" });
    return buildMonthlySummary(req.user.sub, q.data.month);
  });

  app.get("/me/notifications", { preHandler: app.authenticate }, async (req) => {
    const userId = req.user.sub;
    const [rows, unread] = await Promise.all([
      prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 }),
      prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    const items: NotificationItem[] = rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      data: (n.data as Record<string, unknown> | null) ?? null,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    }));
    const res: NotificationsResponse = { items, unread };
    return res;
  });

  app.post("/me/notifications/read", { preHandler: app.authenticate }, async (req, reply) => {
    const body = markNotificationsReadSchema.safeParse(req.body ?? {});
    if (!body.success) return reply.code(400).send({ error: "Geçersiz istek" });
    const ids = body.data.ids;
    // userId koşulu: başkasının bildirimi işaretlenemez.
    const res = await prisma.notification.updateMany({
      where: { userId: req.user.sub, readAt: null, ...(ids && ids.length > 0 && { id: { in: ids } }) },
      data: { readAt: new Date() },
    });
    return { updated: res.count };
  });

  // ---- Gönüllülük sertifikası ----

  app.post("/me/certificates", { preHandler: app.authenticate }, async (req, reply) => {
    const userId = req.user.sub;
    const [user, donations] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true } }),
      prisma.donation.findMany({
        where: { donorId: userId, status: "PAID" },
        select: { units: true, pooledFromId: true, business: { select: { district: true } } },
      }),
    ]);
    if (donations.length === 0) {
      return reply.code(400).send({ error: "Sertifika için en az bir ödenmiş bağışınız olmalı" });
    }
    const usedUnits = await prisma.redemption.count({ where: { donation: { donorId: userId } } });
    const totalUnits = donations.filter((d) => d.pooledFromId === null).reduce((s, d) => s + d.units, 0);
    const districts = [...new Set(donations.map((d) => d.business.district))].sort((a, b) => a.localeCompare(b, "tr"));

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const cert = await prisma.certificate.create({
          data: { code: certificateCode(), userId, displayName: displayNameOf(user.name), totalUnits, usedUnits, districts },
        });
        return reply.code(201).send(toPublicCert(cert));
      } catch (err) {
        if (!isUniqueViolation(err)) throw err; // kod çakıştı: yeniden dene
      }
    }
    throw new Error("sertifika kodu üretilemedi");
  });

  app.get("/me/certificates", { preHandler: app.authenticate }, async (req) => {
    const rows = await prisma.certificate.findMany({
      where: { userId: req.user.sub },
      orderBy: { issuedAt: "desc" },
      take: 50,
    });
    return { items: rows.map(toPublicCert) };
  });

  // Herkese açık doğrulama: yalnızca ad kısaltması ve sayılar döner.
  app.get<{ Params: { code: string } }>("/certificates/:code", async (req, reply) => {
    const code = req.params.code.toUpperCase();
    const cert = await prisma.certificate.findUnique({ where: { code } });
    if (!cert) return reply.code(404).send({ error: "Sertifika bulunamadı" });
    return toPublicCert(cert);
  });
}
