import { randomInt } from "node:crypto";
import type { FastifyInstance } from "fastify";
import {
  commissionKurus,
  listingPhase,
  pickupSchema,
  reserveSchema,
  type ReservationItem,
  type ReserveResponse,
} from "@askida/shared";
import { prisma } from "../db.js";
import { startOfTodayIstanbul } from "../lib/geo.js";
import { now as clockNow } from "../lib/clock.js";
import { HttpError, SERIALIZABLE, isUniqueViolation, withSerializableRetry } from "../lib/tx.js";
import { mockProvider, type PaymentProvider } from "../payments/provider.js";

// TODO: Gerçek sağlayıcı seçilince (İyzico/PayTR) ödeme yönlendirme + webhook akışına geçilecek.
const payments: PaymentProvider = mockProvider;

type ReservationRow = {
  id: string;
  listingId: string;
  quantity: number;
  amountKurus: number;
  commissionKurus: number;
  pickupCode: string;
  status: "PAID" | "PICKED_UP" | "CANCELLED";
  createdAt: Date;
  pickedUpAt: Date | null;
  listing: { title: string; business: { name: string; district: string } };
};

const reservationInclude = { listing: { select: { title: true, business: { select: { name: true, district: true } } } } } as const;

function toItem(r: ReservationRow, opts: { maskCode?: boolean } = {}): ReservationItem {
  return {
    id: r.id,
    listingId: r.listingId,
    listingTitle: r.listing.title,
    businessName: r.listing.business.name,
    district: r.listing.business.district,
    quantity: r.quantity,
    amountKurus: r.amountKurus,
    commissionKurus: r.commissionKurus,
    // İşletme listesinde kod gizlenir: teslim kodu yalnızca alıcıdadır, kasiyer girerek doğrular.
    pickupCode: opts.maskCode ? "••••••" : r.pickupCode,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    pickedUpAt: r.pickedUpAt?.toISOString() ?? null,
  };
}

export async function reservationRoutes(app: FastifyInstance) {
  /**
   * Son saat indirimli satın alma. Yalnızca DISCOUNT aşamasında; adet koşullu düşer
   * (eşzamanlı alımda eksiye düşmez). idempotencyKey ile tekrar eden istek aynı rezervasyonu döner.
   */
  app.post<{ Params: { id: string } }>("/listings/:id/reserve", { preHandler: app.authenticate }, async (req, reply) => {
    const body = reserveSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz istek", details: body.error.flatten() });
    const { quantity, idempotencyKey } = body.data;
    const listingId = req.params.id;
    const userId = req.user.sub;

    const replay = async () => {
      const existing = await prisma.reservation.findUnique({ where: { idempotencyKey }, include: reservationInclude });
      if (!existing) return null;
      if (existing.userId !== userId || existing.listingId !== listingId) {
        return reply.code(409).send({ error: "Bu işlem anahtarı başka bir işleme ait" });
      }
      const res: ReserveResponse = { reservation: toItem(existing), pickupCode: existing.pickupCode };
      return reply.code(200).send(res);
    };
    const replayed = await replay();
    if (replayed) return replayed;

    const now = clockNow();
    const listing = await prisma.listing.findFirst({
      where: { id: listingId, active: true, business: { active: true } },
      select: { discountPriceKurus: true, discountMinutes: true, availableUntil: true, quantity: true, businessId: true, title: true },
    });
    if (!listing || (listing.availableUntil && listing.availableUntil <= now) || listing.quantity <= 0) {
      return reply.code(404).send({ error: "Ürün bulunamadı ya da tükendi" });
    }
    if (listingPhase(listing, now) !== "DISCOUNT" || listing.discountPriceKurus == null) {
      return reply.code(409).send({ error: "Bu ürün şu an indirimli satışta değil" });
    }
    if (listing.quantity < quantity) return reply.code(409).send({ error: "Yeterli adet kalmadı" });

    const amountKurus = listing.discountPriceKurus * quantity;
    const charge = await payments.charge({
      amountKurus,
      idempotencyKey,
      description: `Askıda son saat - ${listing.title} x${quantity}`,
    });
    if (!charge.ok) return reply.code(402).send({ error: "Ödeme alınamadı" });

    try {
      const created = await withSerializableRetry(() =>
        prisma.$transaction(async (tx) => {
          const dec = await tx.listing.updateMany({
            where: { id: listingId, active: true, quantity: { gte: quantity }, availableUntil: { gt: clockNow() } },
            data: { quantity: { decrement: quantity } },
          });
          // TODO: gerçek sağlayıcıda burada ödeme iadesi tetiklenir (sahte sağlayıcıda para hareketi yok).
          if (dec.count === 0) throw new HttpError(409, "Yeterli adet kalmadı");

          // 6 haneli kod, bu işletmenin bugünkü ödenmiş rezervasyonları arasında benzersiz.
          const taken = new Set(
            (
              await tx.reservation.findMany({
                where: { businessId: listing.businessId, status: "PAID", createdAt: { gte: startOfTodayIstanbul() } },
                select: { pickupCode: true },
              })
            ).map((r) => r.pickupCode),
          );
          let pickupCode = "";
          for (let i = 0; i < 50; i++) {
            const c = String(randomInt(1_000_000)).padStart(6, "0");
            if (!taken.has(c)) {
              pickupCode = c;
              break;
            }
          }
          if (!pickupCode) throw new HttpError(503, "Teslim kodu üretilemedi, tekrar deneyin");

          return tx.reservation.create({
            data: {
              listingId,
              businessId: listing.businessId,
              userId,
              quantity,
              amountKurus,
              commissionKurus: commissionKurus(amountKurus),
              pickupCode,
              idempotencyKey,
            },
            include: reservationInclude,
          });
        }, SERIALIZABLE),
      );
      req.log.info({ reservationId: created.id, listingId, quantity }, "son saat satışı");
      const res: ReserveResponse = { reservation: toItem(created), pickupCode: created.pickupCode };
      return reply.code(201).send(res);
    } catch (err) {
      if (err instanceof HttpError) return reply.code(err.status).send({ error: err.message });
      if (isUniqueViolation(err)) {
        // Aynı anahtarla eşzamanlı ikinci istek: kazananın kaydını döndür.
        const again = await replay();
        if (again) return again;
      }
      throw err;
    }
  });

  app.get("/me/reservations", { preHandler: app.authenticate }, async (req) => {
    const rows = await prisma.reservation.findMany({
      where: { userId: req.user.sub },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: reservationInclude,
    });
    return { items: rows.map((r) => toItem(r)) };
  });

  // İşletme: bugünkü son saat satışları (kod gizli).
  app.get("/panel/reservations", { preHandler: app.requireStaff }, async (req) => {
    const rows = await prisma.reservation.findMany({
      where: { businessId: req.user.businessId!, createdAt: { gte: startOfTodayIstanbul() } },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: reservationInclude,
    });
    return { items: rows.map((r) => toItem(r, { maskCode: true })) };
  });

  // Teslim: yalnızca kendi işletmesinin, bugünkü ve ödenmiş rezervasyonu.
  app.post("/panel/reservations/pickup", { preHandler: app.requireStaff }, async (req, reply) => {
    const body = pickupSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "6 haneli teslim kodunu girin" });
    const businessId = req.user.businessId!;
    const today = startOfTodayIstanbul();
    const { pickupCode } = body.data;

    const res = await prisma.reservation.updateMany({
      where: { pickupCode, businessId, status: "PAID", createdAt: { gte: today } },
      data: { status: "PICKED_UP", pickedUpAt: new Date() },
    });
    if (res.count === 0) {
      const done = await prisma.reservation.findFirst({
        where: { pickupCode, businessId, status: "PICKED_UP", createdAt: { gte: today } },
        select: { id: true },
      });
      if (done) return reply.code(409).send({ error: "Bu ürün zaten teslim edildi" });
      return reply.code(404).send({ error: "Teslim kodu bulunamadı" });
    }
    const r = await prisma.reservation.findFirstOrThrow({
      where: { pickupCode, businessId, status: "PICKED_UP", createdAt: { gte: today } },
      orderBy: { pickedUpAt: "desc" },
      include: reservationInclude,
    });
    return toItem(r, { maskCode: true });
  });
}
