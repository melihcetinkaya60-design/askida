import type { FastifyInstance } from "fastify";
import { Prisma } from "@prisma/client";
import { BENEFICIARY_DAILY_LIMIT, createListingSchema, redeemSchema, registerBeneficiarySchema } from "@askida/shared";
import { activeListingsWhere } from "./businesses.js";
import { prisma } from "../db.js";
import { startOfTodayIstanbul } from "../lib/geo.js";
import { beneficiaryCode, hashTc } from "../lib/tc.js";

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Serializable işlemde eşzamanlı iki kasiyer çakışırsa Postgres birini geri çevirir (P2034).
 * Bu beklenen bir durumdur: kısa bekleyip yeniden deneriz.
 */
async function withSerializableRetry<T>(fn: () => Promise<T>, attempts = 5): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      const conflict = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2034";
      if (!conflict || i >= attempts) throw err;
      await new Promise((r) => setTimeout(r, 20 * i + Math.random() * 30));
    }
  }
}

export async function businessPanelRoutes(app: FastifyInstance) {
  // Kasiyer ekranı özeti: bakiye, bugünkü kullanım, son işlemler.
  app.get("/panel/summary", { preHandler: app.requireStaff }, async (req) => {
    const businessId = req.user.businessId!;
    const today = startOfTodayIstanbul();
    const [business, todayRedemptions, recentDonations] = await Promise.all([
      prisma.business.findUniqueOrThrow({
        where: { id: businessId },
        select: { id: true, name: true, active: true, balanceUnits: true, unitPriceKurus: true, dailyLimitPerPerson: true, qrSlug: true },
      }),
      prisma.redemption.count({ where: { businessId, createdAt: { gte: today } } }),
      prisma.donation.findMany({
        where: { businessId, status: "PAID" },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, units: true, amountKurus: true, createdAt: true },
      }),
    ]);
    return { business, todayRedemptions, recentDonations };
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
      const redemption = await withSerializableRetry(() => prisma.$transaction(
        async (tx) => {
          let beneficiaryId: string | null = null;
          if (body.data.beneficiaryCode) {
            const ben = await tx.beneficiary.findUnique({ where: { code: body.data.beneficiaryCode.toUpperCase() } });
            if (!ben) throw new HttpError(404, "Kod bulunamadı");
            const usedToday = await tx.redemption.count({
              where: { beneficiaryId: ben.id, createdAt: { gte: startOfTodayIstanbul() } },
            });
            if (usedToday >= BENEFICIARY_DAILY_LIMIT) throw new HttpError(429, "Bu kişinin bugünkü hakkı doldu");
            beneficiaryId = ben.id;
          }

          const listingId = body.data.listingId ?? null;
          if (listingId) {
            // İlandan düş: yalnızca bu işletmenin, süresi dolmamış ve adedi kalan ilanı.
            const dec = await tx.listing.updateMany({
              where: { id: listingId, businessId, ...activeListingsWhere() },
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
          }

          return tx.redemption.create({ data: { businessId, cashierId, beneficiaryId, listingId } });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      ));
      const { balanceUnits } = await prisma.business.findUniqueOrThrow({
        where: { id: businessId },
        select: { balanceUnits: true },
      });
      req.log.info({ redemptionId: redemption.id, businessId }, "askıda kullanıldı");
      return reply.code(201).send({ redemption, balanceUnits });
    } catch (err) {
      if (err instanceof HttpError) return reply.code(err.status).send({ error: err.message });
      throw err;
    }
  });

  // ---- "Askıya ekle": işletmenin kendi artan ürünleri ----

  app.get("/panel/listings", { preHandler: app.requireStaff }, async (req) => {
    const items = await prisma.listing.findMany({
      where: { businessId: req.user.businessId!, ...activeListingsWhere() },
      orderBy: { createdAt: "desc" },
    });
    return { items };
  });

  app.post("/panel/listings", { preHandler: app.requireStaff }, async (req, reply) => {
    const body = createListingSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz ürün bilgisi", details: body.error.flatten() });
    const until = body.data.availableUntil ? new Date(body.data.availableUntil) : null;
    if (until && until <= new Date()) return reply.code(400).send({ error: "Son saat ileri bir zaman olmalı" });
    const listing = await prisma.listing.create({
      data: { ...body.data, availableUntil: until, businessId: req.user.businessId!, source: "SURPLUS" },
    });
    req.log.info({ listingId: listing.id, businessId: listing.businessId }, "askıya ürün eklendi");
    return reply.code(201).send(listing);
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
