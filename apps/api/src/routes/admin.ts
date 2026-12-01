import type { FastifyInstance } from "fastify";
import type { Prisma } from "@prisma/client";
import {
  adminRejectSchema,
  ADMIN_BUSINESS_STATUSES,
  type AdminBusinessItem,
  type AdminBusinessesResponse,
  type AdminCorporateInquiriesResponse,
  type AdminStats,
} from "@askida/shared";
import { prisma } from "../db.js";
import { now } from "../lib/clock.js";
import { businessReviewStatus } from "../lib/access.js";
import { notifyUser } from "../lib/notify.js";
import { startOfMonthIstanbul, startOfTodayIstanbul } from "../lib/geo.js";

/** Tüm /admin/* uçları requireAdmin ile korunur (rol DB'den okunur). */
export async function adminRoutes(app: FastifyInstance) {
  const guard = { preHandler: app.requireAdmin };

  // Yönetici işlemleri yapılandırılmış log satırı olarak kaydedilir.
  const audit = (req: { log: { info: (o: object, m: string) => void }; user: { sub: string } }, businessId: string, action: string, extra: object = {}) =>
    req.log.info({ audit: true, adminId: req.user.sub, businessId, action, ...extra }, "admin işlemi");

  app.get("/admin/stats", guard, async () => {
    const at = now();
    const [active, pending, donors, todayUsed, month, pendingCorporate] = await Promise.all([
      prisma.business.count({ where: { active: true } }),
      prisma.business.count({ where: { active: false, approvedAt: null, rejectedReason: null } }),
      prisma.user.count({ where: { role: "DONOR" } }),
      prisma.redemption.count({ where: { createdAt: { gte: startOfTodayIstanbul(at) } } }),
      prisma.donation.aggregate({ where: { status: "PAID", createdAt: { gte: startOfMonthIstanbul(at) } }, _sum: { amountKurus: true } }),
      prisma.corporateInquiry.count(),
    ]);
    const res: AdminStats = {
      businesses: { active, pending },
      donors,
      todayUsed,
      monthDonatedKurus: month._sum.amountKurus ?? 0,
      pendingCorporate,
    };
    return res;
  });

  app.get<{ Querystring: { status?: string } }>("/admin/businesses", guard, async (req, reply) => {
    const status = req.query.status;
    if (status !== undefined && !(ADMIN_BUSINESS_STATUSES as readonly string[]).includes(status)) {
      return reply.code(400).send({ error: "Geçersiz durum (pending, active, inactive)" });
    }
    const where: Prisma.BusinessWhereInput =
      status === "active"
        ? { active: true }
        : status === "pending"
          ? { active: false, approvedAt: null, rejectedReason: null }
          : status === "inactive"
            ? { active: false, OR: [{ approvedAt: { not: null } }, { rejectedReason: { not: null } }] }
            : {};
    const rows = await prisma.business.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true, name: true, district: true, address: true, category: true, kind: true, taxNumber: true,
        unitPriceKurus: true, balanceUnits: true, active: true, approvedAt: true, rejectedReason: true, createdAt: true,
        staff: { where: { role: "BUSINESS_OWNER" }, take: 1, select: { id: true, name: true, email: true, phone: true } },
      },
    });
    const res: AdminBusinessesResponse = {
      items: rows.map((b): AdminBusinessItem => ({
        id: b.id, name: b.name, district: b.district, address: b.address, category: b.category, kind: b.kind,
        taxNumber: b.taxNumber, unitPriceKurus: b.unitPriceKurus, balanceUnits: b.balanceUnits,
        status: businessReviewStatus(b), rejectedReason: b.rejectedReason, createdAt: b.createdAt.toISOString(),
        owner: b.staff[0] ?? null,
      })),
    };
    return res;
  });

  // Sahiplere sistem bildirimi (onay/red); tercihlerden bağımsızdır.
  async function notifyOwners(businessId: string, title: string, body: string, data: Prisma.InputJsonValue) {
    const owners = await prisma.user.findMany({ where: { businessId, role: "BUSINESS_OWNER" }, select: { id: true } });
    for (const o of owners) await notifyUser(prisma, { userId: o.id, type: "BUSINESS_REVIEW", title, body, data });
  }

  app.post<{ Params: { id: string } }>("/admin/businesses/:id/approve", guard, async (req, reply) => {
    const res = await prisma.business.updateMany({
      where: { id: req.params.id, active: false },
      data: { active: true, approvedAt: now(), rejectedReason: null },
    });
    if (res.count === 0) {
      const exists = await prisma.business.findUnique({ where: { id: req.params.id }, select: { id: true } });
      return exists ? reply.code(409).send({ error: "İşletme zaten aktif" }) : reply.code(404).send({ error: "İşletme bulunamadı" });
    }
    const b = await prisma.business.findUniqueOrThrow({ where: { id: req.params.id }, select: { name: true } });
    audit(req, req.params.id, "approve");
    await notifyOwners(req.params.id, "İşletmen onaylandı", `${b.name} onaylandı; artık haritada görünüyor ve askıda kabul edebilirsin.`, { businessId: req.params.id, decision: "approved" });
    return reply.code(200).send({ id: req.params.id, status: "active" });
  });

  app.post<{ Params: { id: string } }>("/admin/businesses/:id/reject", guard, async (req, reply) => {
    const body = adminRejectSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Red sebebi gerekli" });
    // Yalnızca onay bekleyen başvuru reddedilir; yayındaki işletme için "pasife al" kullanılır.
    const res = await prisma.business.updateMany({
      where: { id: req.params.id, active: false, approvedAt: null },
      data: { rejectedReason: body.data.reason },
    });
    if (res.count === 0) {
      const b = await prisma.business.findUnique({ where: { id: req.params.id }, select: { id: true } });
      return b ? reply.code(409).send({ error: "Yalnızca onay bekleyen başvurular reddedilebilir" }) : reply.code(404).send({ error: "İşletme bulunamadı" });
    }
    const b = await prisma.business.findUniqueOrThrow({ where: { id: req.params.id }, select: { name: true } });
    audit(req, req.params.id, "reject", { reason: body.data.reason });
    await notifyOwners(req.params.id, "Başvurun onaylanmadı", `${b.name} başvurusu onaylanmadı: ${body.data.reason}`, { businessId: req.params.id, decision: "rejected", reason: body.data.reason });
    return reply.code(200).send({ id: req.params.id, status: "inactive" });
  });

  app.post<{ Params: { id: string } }>("/admin/businesses/:id/deactivate", guard, async (req, reply) => {
    const res = await prisma.business.updateMany({ where: { id: req.params.id, active: true }, data: { active: false } });
    if (res.count === 0) {
      const b = await prisma.business.findUnique({ where: { id: req.params.id }, select: { id: true } });
      return b ? reply.code(409).send({ error: "İşletme zaten aktif değil" }) : reply.code(404).send({ error: "İşletme bulunamadı" });
    }
    audit(req, req.params.id, "deactivate");
    return reply.code(200).send({ id: req.params.id, status: "inactive" });
  });

  // IP özeti (ipHash) seçilmez.
  app.get("/admin/corporate-inquiries", guard, async () => {
    const rows = await prisma.corporateInquiry.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, companyName: true, contactName: true, email: true, phone: true, estimatedMonthlyUnits: true, message: true, createdAt: true },
    });
    const res: AdminCorporateInquiriesResponse = { items: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) };
    return res;
  });
}
