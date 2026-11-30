import type { FastifyInstance } from "fastify";
import {
  BENEFICIARY_DAILY_LIMIT,
  createHoldSchema,
  listingPhase,
  type Hold,
  type HoldConflictResponse,
  type QuotaResponse,
} from "@askida/shared";
import { prisma } from "../db.js";
import { startOfTodayIstanbul } from "../lib/geo.js";
import { now } from "../lib/clock.js";
import { generateHoldCode, holdExpiresAt } from "../lib/holds.js";
import { HttpError, SERIALIZABLE, withSerializableRetry } from "../lib/tx.js";
import { activeListingsWhere, alternativesFor } from "./businesses.js";
import { isOpenAtRow } from "../lib/open-row.js";

/** Lazy sona erme: süresi geçen ACTIVE ayırmalar EXPIRED olur (okuma/yazma anında). */
async function expireStale(db: Pick<typeof prisma, "hold">, at: Date, scope: { beneficiaryId?: string; businessId?: string }) {
  await db.hold.updateMany({ where: { ...scope, status: "ACTIVE", expiresAt: { lte: at } }, data: { status: "EXPIRED" } });
}

const holdInclude = {
  business: { select: { name: true, district: true } },
  listing: { select: { title: true } },
} as const;

type HoldRow = {
  id: string;
  code: string;
  businessId: string;
  listingId: string | null;
  createdAt: Date;
  expiresAt: Date;
  status: Hold["status"];
  business: { name: string; district: string };
  listing: { title: string } | null;
};

export function toHold(h: HoldRow): Hold {
  return {
    id: h.id,
    code: h.code,
    businessId: h.businessId,
    businessName: h.business.name,
    district: h.business.district,
    listingId: h.listingId,
    listingTitle: h.listing?.title ?? null,
    createdAt: h.createdAt.toISOString(),
    expiresAt: h.expiresAt.toISOString(),
    status: h.status,
  };
}

class NoStock extends Error {
  constructor(message: string, public businessId: string) {
    super(message);
  }
}

export async function holdRoutes(app: FastifyInstance) {
  app.get("/me/quota", { preHandler: app.requireBeneficiary }, async (req) => {
    const beneficiaryId = req.beneficiaryId!;
    const at = now();
    await expireStale(prisma, at, { beneficiaryId });
    const [usedToday, active] = await Promise.all([
      prisma.redemption.count({ where: { beneficiaryId, createdAt: { gte: startOfTodayIstanbul(at) } } }),
      prisma.hold.findFirst({ where: { beneficiaryId, status: "ACTIVE", expiresAt: { gt: at } }, include: holdInclude }),
    ]);
    const res: QuotaResponse = {
      dailyLimit: BENEFICIARY_DAILY_LIMIT,
      usedToday,
      remaining: Math.max(0, BENEFICIARY_DAILY_LIMIT - usedToday),
      activeHold: active ? toHold(active) : null,
    };
    return res;
  });

  /**
   * "Senin için 30 dk ayrıldı". Serializable işlem: eşzamanlı iki ayırma aynı son birimi alamaz,
   * kişi başı tek aktif ayırma ve günlük hak ayırma anında kontrol edilir.
   * 409: stok yok/kapalı (alternatiflerle) ya da zaten aktif ayırma; 429: günlük hak doldu.
   */
  app.post("/holds", { preHandler: app.requireBeneficiary }, async (req, reply) => {
    const body = createHoldSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz istek" });
    const { businessId, listingId } = body.data;
    const beneficiaryId = req.beneficiaryId!;

    try {
      const hold = await withSerializableRetry(() =>
        prisma.$transaction(async (tx) => {
          const at = now();
          await expireStale(tx, at, { beneficiaryId });
          await expireStale(tx, at, { businessId });

          if (await tx.hold.findFirst({ where: { beneficiaryId, status: "ACTIVE" }, select: { id: true } })) {
            throw new HttpError(409, "Zaten aktif bir ayırmanız var; önce onu kullanın ya da vazgeçin");
          }
          const usedToday = await tx.redemption.count({
            where: { beneficiaryId, createdAt: { gte: startOfTodayIstanbul(at) } },
          });
          if (usedToday >= BENEFICIARY_DAILY_LIMIT) throw new HttpError(429, "Bugünkü hakkınız doldu, yarın tekrar deneyin");

          const biz = await tx.business.findFirst({
            where: { id: businessId, active: true },
            select: { balanceUnits: true, openingHours: true, listings: { where: activeListingsWhere(at), select: { id: true, quantity: true, discountPriceKurus: true, discountMinutes: true, availableUntil: true } } },
          });
          if (!biz) throw new HttpError(404, "İşletme bulunamadı");
          if (isOpenAtRow(biz.openingHours, at) === false) throw new NoStock("İşletme şu an kapalı", businessId);

          const holds = await tx.hold.findMany({
            where: { businessId, status: "ACTIVE", expiresAt: { gt: at } },
            select: { code: true, listingId: true },
          });
          if (listingId) {
            const l = biz.listings.find((x) => x.id === listingId);
            if (!l) throw new NoStock("Bu ürün askıda kalmadı", businessId);
            if (listingPhase(l, at) === "DISCOUNT") throw new NoStock("Bu ürün şu an indirimli satışta, ücretsiz ayrılamaz", businessId);
            if (l.quantity - holds.filter((h) => h.listingId === listingId).length <= 0) throw new NoStock("Bu ürün başkası için ayrıldı", businessId);
          } else {
            const total = biz.balanceUnits + biz.listings.reduce((s, l) => s + l.quantity, 0);
            if (total - holds.length <= 0) throw new NoStock("Bu işletmede şu an askıda ürün kalmadı", businessId);
          }

          const code = generateHoldCode(new Set(holds.map((h) => h.code)));
          if (!code) throw new HttpError(503, "Kod üretilemedi, tekrar deneyin");
          return tx.hold.create({
            data: { code, beneficiaryId, businessId, listingId: listingId ?? null, expiresAt: holdExpiresAt(at) },
            include: holdInclude,
          });
        }, SERIALIZABLE),
      );
      req.log.info({ holdId: hold.id, businessId }, "ayırma oluşturuldu");
      return reply.code(201).send(toHold(hold));
    } catch (err) {
      if (err instanceof NoStock) {
        const res: HoldConflictResponse = { error: err.message, alternatives: await alternativesFor(err.businessId) };
        return reply.code(409).send(res);
      }
      if (err instanceof HttpError) return reply.code(err.status).send({ error: err.message });
      throw err;
    }
  });

  // Vazgeç: yalnızca kendi aktif ayırması.
  app.delete<{ Params: { id: string } }>("/holds/:id", { preHandler: app.requireBeneficiary }, async (req, reply) => {
    const res = await prisma.hold.updateMany({
      where: { id: req.params.id, beneficiaryId: req.beneficiaryId!, status: "ACTIVE", expiresAt: { gt: now() } },
      data: { status: "CANCELLED" },
    });
    if (res.count === 0) return reply.code(404).send({ error: "Aktif ayırma bulunamadı" });
    return reply.code(204).send();
  });
}
