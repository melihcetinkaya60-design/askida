import type { FastifyInstance } from "fastify";
import { Prisma } from "@prisma/client";
import { BENEFICIARY_DAILY_LIMIT, businessUpdateSchema, cancelListingSchema, createListingSchema, locativeTr, redeemSchema, registerBeneficiarySchema, staffCreateSchema, type StaffListResponse, type StaffMember } from "@askida/shared";
import { activeListingsWhere } from "./businesses.js";
import { prisma } from "../db.js";
import { hashPassword } from "../lib/password.js";
import { staffRemovalDecision } from "../lib/access.js";
import { startOfTodayIstanbul } from "../lib/geo.js";
import { now } from "../lib/clock.js";
import { beneficiaryCode, hashTc } from "../lib/tc.js";
import { HttpError, SERIALIZABLE, hhmmIstanbul, withSerializableRetry } from "../lib/tx.js";
import { notifyUser } from "../lib/notify.js";
import { syncBadgesSafe } from "../lib/badges.js";
import { loadResponseScores } from "../lib/response-score.js";
import { istanbulDay } from "../lib/story.js";
import { photoExists } from "../lib/upload-store.js";
import type { DaySummary } from "@askida/shared";

export async function businessPanelRoutes(app: FastifyInstance) {
  // Kasiyer ekranı özeti: bakiye, bugünkü kullanım, son işlemler.
  app.get("/panel/summary", { preHandler: app.requireStaff }, async (req) => {
    const businessId = req.user.businessId!;
    const today = startOfTodayIstanbul();
    const [business, todayRedemptions, recentDonations, discountSales] = await Promise.all([
      prisma.business.findUniqueOrThrow({
        where: { id: businessId },
        select: { id: true, name: true, address: true, district: true, active: true, balanceUnits: true, unitPriceKurus: true, dailyLimitPerPerson: true, qrSlug: true, openingHours: true, lat: true, lng: true },
      }),
      prisma.redemption.count({ where: { businessId, createdAt: { gte: today } } }),
      prisma.donation.findMany({
        where: { businessId, status: "PAID" },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, units: true, amountKurus: true, createdAt: true },
      }),
      // Bugünkü son saat satışları: ödenmiş + teslim edilmiş, komisyon düşülmüş.
      prisma.reservation.aggregate({
        where: { businessId, status: { in: ["PAID", "PICKED_UP"] }, createdAt: { gte: today } },
        _sum: { amountKurus: true, commissionKurus: true },
      }),
    ]);
    const todayDiscountRevenueKurus = (discountSales._sum.amountKurus ?? 0) - (discountSales._sum.commissionKurus ?? 0);
    return { business, todayRedemptions, recentDonations, todayDiscountRevenueKurus };
  });

  /**
   * Kasiyer tek tuşla bakiyeden 1 birim düşer. Telefonsuz ihtiyaç sahibinde kod yoktur;
   * uygulamalı ihtiyaç sahibinde kısa anonim kod ile günlük kota kontrol edilir.
   * İşletme T.C. no'yu hiçbir zaman görmez.
   */
  app.post("/panel/redeem", { preHandler: app.requireStaff }, async (req, reply) => {
    const body = redeemSchema.safeParse(req.body ?? {});
    if (!body.success) return reply.code(400).send({ error: "Geçersiz istek" });
    const businessId = req.user.businessId!;
    const cashierId = req.user.sub;

    try {
      const { created: redemption, donorId } = await withSerializableRetry(() => prisma.$transaction(
        async (tx) => {
          const at = now();
          let donation: { id: string; donorId: string | null } | null = null;
          let beneficiaryId: string | null = null;
          let listingId: string | null = body.data.listingId ?? null;
          let holdId: string | null = null;

          if (body.data.holdCode) {
            // Uygulamadan ayrılmış kod: ayırma tüketilir; ilan/kişi ayırmadan gelir.
            await tx.hold.updateMany({ where: { businessId, status: "ACTIVE", expiresAt: { lte: at } }, data: { status: "EXPIRED" } });
            const hold = await tx.hold.findFirst({
              where: { businessId, code: body.data.holdCode, status: "ACTIVE", expiresAt: { gt: at } },
            });
            if (!hold) throw new HttpError(404, "Ayırma kodu bulunamadı ya da süresi doldu");
            const usedToday = await tx.redemption.count({
              where: { beneficiaryId: hold.beneficiaryId, createdAt: { gte: startOfTodayIstanbul(at) } },
            });
            if (usedToday >= BENEFICIARY_DAILY_LIMIT) throw new HttpError(429, "Bu kişinin bugünkü hakkı doldu");
            beneficiaryId = hold.beneficiaryId;
            listingId = hold.listingId;
            holdId = hold.id;
          } else if (body.data.beneficiaryCode) {
            const ben = await tx.beneficiary.findUnique({ where: { code: body.data.beneficiaryCode.toUpperCase() } });
            if (!ben) throw new HttpError(404, "Kod bulunamadı");
            const usedToday = await tx.redemption.count({
              where: { beneficiaryId: ben.id, createdAt: { gte: startOfTodayIstanbul(at) } },
            });
            if (usedToday >= BENEFICIARY_DAILY_LIMIT) throw new HttpError(429, "Bu kişinin bugünkü hakkı doldu");
            beneficiaryId = ben.id;
            // Kod okutuldu ve bu işletmede aktif ayırması varsa o da tüketilir.
            const active = await tx.hold.findFirst({
              where: { beneficiaryId: ben.id, businessId, status: "ACTIVE", expiresAt: { gt: at } },
              select: { id: true },
            });
            holdId = active?.id ?? null;
          }

          if (listingId) {
            // İlandan düş: yalnızca bu işletmenin, süresi dolmamış ve adedi kalan ilanı.
            const dec = await tx.listing.updateMany({
              where: { id: listingId, businessId, ...activeListingsWhere(at) },
              data: { quantity: { decrement: 1 } },
            });
            if (dec.count === 0) throw new HttpError(409, "Bu ürün askıda kalmadı");
          } else {
            // Koşullu düşüş: bakiye 0 iken eşzamanlı iki istek gelse bile eksiye düşmez.
            const dec = await tx.business.updateMany({
              where: { id: businessId, balanceUnits: { gt: 0 } },
              data: { balanceUnits: { decrement: 1 } },
            });
            if (dec.count === 0) throw new HttpError(409, "Askıda bakiye yok");

            // FIFO: işletmenin en eski, kalan birimi olan ödenmiş bağışından 1 düş.
            // Koşullu düşüş eşzamanlı çift tüketimi engeller; uygun bağış yoksa (seed bakiyesi) yalnızca bakiye düşer.
            for (let tries = 0; tries < 3 && !donation; tries++) {
              const candidate = await tx.donation.findFirst({
                where: { businessId, status: "PAID", remainingUnits: { gt: 0 } },
                orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }, { id: "asc" }],
                select: { id: true, donorId: true },
              });
              if (!candidate) break;
              const taken = await tx.donation.updateMany({
                where: { id: candidate.id, remainingUnits: { gt: 0 } },
                data: { remainingUnits: { decrement: 1 } },
              });
              if (taken.count === 1) donation = candidate;
            }
          }

          const created = await tx.redemption.create({
            data: { businessId, cashierId, beneficiaryId, listingId, donationId: donation?.id ?? null },
          });
          if (holdId) await tx.hold.update({ where: { id: holdId }, data: { status: "USED" } });

          // Bağışçıya "bağışın ulaştı" bildirimi. İhtiyaç sahibi hakkında hiçbir bilgi yazılmaz.
          if (donation?.donorId) {
            const biz = await tx.business.findUniqueOrThrow({
              where: { id: businessId },
              select: { district: true, category: true },
            });
            const unit = biz.category === "FOOD" ? "1 porsiyon" : "1 giyim ürünü";
            await notifyUser(tx, {
              userId: donation.donorId,
              type: "DONATION_USED",
              title: "Bağışın ulaştı",
              body: `Bıraktığın ${unit} bugün ${hhmmIstanbul(created.createdAt)}'de ${locativeTr(biz.district)} bir kişiye ulaştı.`,
              data: { donationId: donation.id, businessId, redemptionId: created.id },
            }, at);
          }
          return { created, donorId: donation?.donorId ?? null };
        },
        SERIALIZABLE,
      ));
      const { balanceUnits } = await prisma.business.findUniqueOrThrow({
        where: { id: businessId },
        select: { balanceUnits: true },
      });
      req.log.info({ redemptionId: redemption.id, businessId }, "askıda kullanıldı");
      // Rozet kontrolü işlem dışında: hata ana akışı bozmaz.
      await syncBadgesSafe(donorId, req.log);
      return reply.code(201).send({ redemption, balanceUnits });
    } catch (err) {
      if (err instanceof HttpError) return reply.code(err.status).send({ error: err.message });
      throw err;
    }
  });

  // Gün sonu özeti (İstanbul günü): kasiyer ana ekranı ve paylaşılabilir özet için.
  app.get("/panel/day-summary", { preHandler: app.requireStaff }, async (req) => {
    const businessId = req.user.businessId!;
    const at = now();
    const today = startOfTodayIstanbul(at);
    const [business, redeemedCount, holdsUsed, holdsExpired, donations, discountSales, listingsActive, scores] = await Promise.all([
      prisma.business.findUniqueOrThrow({ where: { id: businessId }, select: { balanceUnits: true } }),
      prisma.redemption.count({ where: { businessId, createdAt: { gte: today } } }),
      prisma.hold.count({ where: { businessId, status: "USED", createdAt: { gte: today } } }),
      // Süresi geçmiş ama henüz EXPIRED'a çevrilmemiş ACTIVE kayıtlar da kaçırılmış sayılır.
      prisma.hold.count({
        where: { businessId, createdAt: { gte: today }, OR: [{ status: "EXPIRED" }, { status: "ACTIVE", expiresAt: { lte: at } }] },
      }),
      prisma.donation.aggregate({ where: { businessId, status: "PAID", createdAt: { gte: today } }, _sum: { units: true } }),
      prisma.reservation.aggregate({
        where: { businessId, status: { in: ["PAID", "PICKED_UP"] }, createdAt: { gte: today } },
        _sum: { amountKurus: true, commissionKurus: true },
      }),
      prisma.listing.count({ where: { businessId, ...activeListingsWhere(at) } }),
      loadResponseScores([businessId], at),
    ]);
    const res: DaySummary = {
      date: istanbulDay(at),
      redeemedCount,
      holdsUsed,
      holdsExpired,
      donationsIn: donations._sum.units ?? 0,
      discountRevenueKurus: (discountSales._sum.amountKurus ?? 0) - (discountSales._sum.commissionKurus ?? 0),
      balanceNow: business.balanceUnits,
      listingsActive,
      responseScore: scores.get(businessId) ?? null,
    };
    return res;
  });

  // İşletme bilgileri (ad, adres, ilçe, birim bedeli, çalışma saatleri): yalnızca işletme sahibi. Vergi no değiştirilemez.
  app.patch("/panel/business", { preHandler: app.requireOwner }, async (req, reply) => {
    const body = businessUpdateSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz işletme bilgisi", details: body.error.flatten() });
    const { openingHours, ...rest } = body.data;
    const b = await prisma.business.update({
      where: { id: req.user.businessId! },
      data: { ...rest, ...(openingHours !== undefined && { openingHours }) },
      select: { id: true, name: true, address: true, district: true, unitPriceKurus: true, openingHours: true, lat: true, lng: true },
    });
    req.log.info({ businessId: b.id, userId: req.user.sub, fields: Object.keys(body.data) }, "işletme bilgisi güncellendi");
    return b;
  });

  // ---- Kasiyerler: yalnızca işletme sahibi, yalnızca kendi işletmesi ----

  app.get("/panel/staff", { preHandler: app.requireOwner }, async (req) => {
    const rows = await prisma.user.findMany({
      where: { businessId: req.user.businessId!, role: { in: ["BUSINESS_OWNER", "CASHIER"] } },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    const res: StaffListResponse = {
      items: rows.map((r) => ({ id: r.id, name: r.name, email: r.email, role: r.role as StaffMember["role"], createdAt: r.createdAt.toISOString() })),
    };
    return res;
  });

  app.post("/panel/staff", { preHandler: app.requireOwner }, async (req, reply) => {
    const body = staffCreateSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const businessId = req.user.businessId!;
    if (await prisma.user.findUnique({ where: { email: body.data.email }, select: { id: true } })) {
      return reply.code(409).send({ error: "Bu e-posta zaten kayıtlı" });
    }
    try {
      const u = await prisma.user.create({
        data: { name: body.data.name, email: body.data.email, passwordHash: await hashPassword(body.data.password), role: "CASHIER", businessId },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
      req.log.info({ businessId, ownerId: req.user.sub, staffId: u.id }, "kasiyer eklendi");
      const res: StaffMember = { id: u.id, name: u.name, email: u.email, role: "CASHIER", createdAt: u.createdAt.toISOString() };
      return reply.code(201).send(res);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        return reply.code(409).send({ error: "Bu e-posta zaten kayıtlı" });
      }
      throw err;
    }
  });

  // Kaldırma = işletme bağı kopar, hesap bağışçıya döner (geçmiş kullanım kayıtları korunur).
  app.delete<{ Params: { userId: string } }>("/panel/staff/:userId", { preHandler: app.requireOwner }, async (req, reply) => {
    const owner = { id: req.user.sub, businessId: req.user.businessId! };
    const target = await prisma.user.findUnique({ where: { id: req.params.userId }, select: { id: true, role: true, businessId: true } });
    const d = staffRemovalDecision(owner, target, req.params.userId);
    if (!d.ok) return reply.code(d.status).send({ error: d.error });
    // Koşullu güncelleme: eşzamanlı değişimde başka işletmenin kullanıcısına dokunulmaz.
    const res = await prisma.user.updateMany({
      where: { id: req.params.userId, businessId: owner.businessId, role: "CASHIER" },
      data: { businessId: null, role: "DONOR" },
    });
    if (res.count === 0) return reply.code(404).send({ error: "Kasiyer bulunamadı" });
    req.log.info({ businessId: owner.businessId, ownerId: owner.id, staffId: req.params.userId }, "kasiyer kaldırıldı");
    return reply.code(204).send();
  });

  // ---- "Askıya ekle": işletmenin kendi artan ürünleri ----

  app.get("/panel/listings", { preHandler: app.requireStaff }, async (req) => {
    const items = await prisma.listing.findMany({
      where: { businessId: req.user.businessId!, ...activeListingsWhere(now()) },
      orderBy: { createdAt: "desc" },
    });
    return { items };
  });

  app.post("/panel/listings", { preHandler: app.requireStaff }, async (req, reply) => {
    const body = createListingSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz ürün bilgisi", details: body.error.flatten() });
    const until = body.data.availableUntil ? new Date(body.data.availableUntil) : null;
    if (until && until <= now()) return reply.code(400).send({ error: "Son saat ileri bir zaman olmalı" });
    if (body.data.photoUrl && !(await photoExists(body.data.photoUrl))) {
      return reply.code(400).send({ error: "Fotoğraf bulunamadı, tekrar yükleyin" });
    }
    const listing = await prisma.listing.create({
      data: { ...body.data, availableUntil: until, businessId: req.user.businessId!, source: "SURPLUS" },
    });
    req.log.info({ listingId: listing.id, businessId: listing.businessId }, "askıya ürün eklendi");
    return reply.code(201).send(listing);
  });

  // İlanı iptal et: kartta "İptal edildi" + alternatifler görünür; açık ayırmalar iptal olur.
  app.post<{ Params: { id: string } }>("/panel/listings/:id/cancel", { preHandler: app.requireStaff }, async (req, reply) => {
    const body = cancelListingSchema.safeParse(req.body ?? {});
    if (!body.success) return reply.code(400).send({ error: "Geçersiz istek" });
    const businessId = req.user.businessId!;
    const at = now();
    const done = await prisma.$transaction(async (tx) => {
      const res = await tx.listing.updateMany({
        where: { id: req.params.id, businessId, cancelledAt: null, active: true },
        data: { active: false, cancelledAt: at, cancelReason: body.data.reason ?? null },
      });
      if (res.count === 0) return false;
      await tx.hold.updateMany({ where: { listingId: req.params.id, status: "ACTIVE" }, data: { status: "CANCELLED" } });
      return true;
    });
    if (!done) return reply.code(404).send({ error: "Ürün bulunamadı ya da zaten iptal edildi" });
    req.log.info({ listingId: req.params.id, businessId }, "ilan iptal edildi");
    return reply.code(204).send();
  });

  // Askıdan kaldır (silmez; geçmiş kullanım kayıtları korunur).
  app.delete<{ Params: { id: string } }>("/panel/listings/:id", { preHandler: app.requireStaff }, async (req, reply) => {
    const res = await prisma.listing.updateMany({
      where: { id: req.params.id, businessId: req.user.businessId! },
      data: { active: false },
    });
    if (res.count === 0) return reply.code(404).send({ error: "Ürün bulunamadı" });
    return reply.code(204).send();
  });

  /**
   * Uygulamalı ihtiyaç sahibi tek seferlik kaydı. Yalnızca T.C. no'nun HMAC özeti saklanır.
   * TODO: e-Devlet / NVİ kimlik doğrulaması eklenmeden canlıya alınmamalı; şu an
   * T.C. no'yu bilen herkes o kişinin kodunu alabilir.
   */
  app.post("/beneficiaries", async (req, reply) => {
    const body = registerBeneficiarySchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz T.C. kimlik numarası" });
    const tcHash = hashTc(body.data.tc);
    const existing = await prisma.beneficiary.findUnique({ where: { tcHash } });
    if (existing) return { code: existing.code };
    const created = await prisma.beneficiary.create({ data: { tcHash, code: beneficiaryCode() } });
    return reply.code(201).send({ code: created.code });
  });
}
