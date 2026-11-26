import type { FastifyInstance } from "fastify";
import { commissionKurus, createDonationSchema } from "@askida/shared";
import { prisma } from "../db.js";
import { mockProvider, type PaymentProvider } from "../payments/provider.js";

// TODO: İyzico/PayTR hesabı açılınca gerçek sağlayıcı burada seçilecek.
const payments: PaymentProvider = mockProvider;

export async function donationRoutes(app: FastifyInstance) {
  /**
   * Bağış oluştur. Girişli kullanıcı ya da QR ile uygulamasız (anonim) bağış.
   * idempotencyKey sayesinde ağ hatasında tekrarlanan istek çift bağış yaratmaz.
   */
  app.post("/donations", async (req, reply) => {
    const body = createDonationSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bağış", details: body.error.flatten() });
    const { businessId, units, idempotencyKey } = body.data;

    // Token varsa bağışçıyı bağla; yoksa anonim bağış.
    let donorId: string | null = null;
    if (req.headers.authorization) {
      try {
        await req.jwtVerify();
        donorId = req.user.sub;
      } catch {
        return reply.code(401).send({ error: "Oturum geçersiz" });
      }
    }

    const existing = await prisma.donation.findUnique({ where: { idempotencyKey } });
    if (existing) {
      if (existing.businessId !== businessId || existing.donorId !== donorId) {
        return reply.code(409).send({ error: "Bu işlem anahtarı başka bir bağışa ait" });
      }
      return reply.code(200).send(existing);
    }

    const business = await prisma.business.findFirst({ where: { id: businessId, active: true } });
    if (!business) return reply.code(404).send({ error: "İşletme bulunamadı" });

    const amountKurus = business.unitPriceKurus * units;
    const donation = await prisma.donation.create({
      data: {
        donorId,
        businessId,
        units,
        amountKurus,
        commissionKurus: commissionKurus(amountKurus),
        paymentProvider: payments.name,
        idempotencyKey,
      },
    });

    const result = await payments.charge({
      amountKurus,
      idempotencyKey,
      description: `Askıda bağış - ${business.name} x${units}`,
    });

    if (!result.ok) {
      req.log.warn({ donationId: donation.id, reason: result.reason }, "ödeme başarısız");
      const failed = await prisma.donation.update({ where: { id: donation.id }, data: { status: "FAILED" } });
      return reply.code(402).send({ error: "Ödeme alınamadı", donation: failed });
    }

    // Bağışın PAID olması ve bakiyenin artması tek işlemde olur.
    const [paid] = await prisma.$transaction([
      prisma.donation.update({
        where: { id: donation.id },
        data: { status: "PAID", paymentRef: result.ref, paidAt: new Date() },
      }),
      prisma.business.update({ where: { id: businessId }, data: { balanceUnits: { increment: units } } }),
    ]);
    req.log.info({ donationId: paid.id, businessId, units }, "bağış alındı");
    return reply.code(201).send(paid);
  });

  app.get("/me/donations", { preHandler: app.authenticate }, async (req) => {
    const items = await prisma.donation.findMany({
      where: { donorId: req.user.sub, status: "PAID" },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { business: { select: { name: true, category: true, district: true } } },
    });
    const totalUnits = items.reduce((s, d) => s + d.units, 0);
    return { items, totalUnits };
  });
}
