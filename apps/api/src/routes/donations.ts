import type { FastifyInstance } from "fastify";
import {
  commissionBreakdown,
  commissionKurus,
  createDonationSchema,
  donationState,
  type DonationListItem,
  type Receipt,
} from "@askida/shared";
import { prisma } from "../db.js";
import { syncBadgesSafe } from "../lib/badges.js";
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
    const { businessId, units, idempotencyKey, poolConsent, storyConsent } = body.data;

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
        poolConsent,
        storyConsent,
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
        data: { status: "PAID", paymentRef: result.ref, paidAt: new Date(), remainingUnits: units },
      }),
      prisma.business.update({ where: { id: businessId }, data: { balanceUnits: { increment: units } } }),
    ]);
    req.log.info({ donationId: paid.id, businessId, units }, "bağış alındı");
    await syncBadgesSafe(donorId, req.log);
    return reply.code(201).send(paid);
  });

  app.get("/me/donations", { preHandler: app.authenticate }, async (req) => {
    const rows = await prisma.donation.findMany({
      where: { donorId: req.user.sub, status: "PAID" },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { business: { select: { name: true, category: true, district: true } } },
    });
    const ids = rows.map((d) => d.id);
    // Toplu sorgular (N+1 yok): bağış başına kullanılan birim ve havuz hedefi.
    const [used, pooled] = ids.length
      ? await Promise.all([
          prisma.redemption.groupBy({ by: ["donationId"], where: { donationId: { in: ids } }, _count: { _all: true } }),
          prisma.donation.findMany({
            where: { pooledFromId: { in: ids } },
            select: { pooledFromId: true, business: { select: { name: true } } },
          }),
        ])
      : [[], []];
    const usedBy = new Map(used.map((u) => [u.donationId, u._count._all]));
    const pooledBy = new Map(pooled.map((p) => [p.pooledFromId, p.business.name]));

    const items: DonationListItem[] = rows.map((d) => {
      const usedUnits = usedBy.get(d.id) ?? 0;
      const pooledTo = pooledBy.get(d.id);
      return {
        id: d.id,
        createdAt: d.createdAt.toISOString(),
        paidAt: d.paidAt?.toISOString() ?? null,
        businessId: d.businessId,
        businessName: d.business.name,
        district: d.business.district,
        category: d.business.category,
        units: d.units,
        amountKurus: d.amountKurus,
        commissionKurus: d.commissionKurus,
        usedUnits,
        remainingUnits: d.remainingUnits,
        state: donationState({ units: d.units, usedUnits, remainingUnits: d.remainingUnits, pooled: pooledTo !== undefined }),
        poolConsent: d.poolConsent,
        ...(pooledTo !== undefined && { pooledTo }),
      };
    });
    // Havuzdan gelen kayıtlar aynı bağışın devamıdır; toplama çift sayılmasın.
    const totalUnits = rows.filter((d) => d.pooledFromId === null).reduce((s, d) => s + d.units, 0);
    return { items, totalUnits };
  });

  // Makbuz: yalnızca kendi bağışı. Başkasının bağışı da "yok" gibi 404 döner (varlık sızdırılmaz).
  app.get<{ Params: { id: string } }>("/me/donations/:id/receipt", { preHandler: app.authenticate }, async (req, reply) => {
    const d = await prisma.donation.findFirst({
      where: { id: req.params.id, donorId: req.user.sub },
      include: { business: { select: { name: true, category: true, district: true } } },
    });
    if (!d) return reply.code(404).send({ error: "Bağış bulunamadı" });
    const usedUnits = await prisma.redemption.count({ where: { donationId: d.id } });
    const b = commissionBreakdown(d.amountKurus);
    const receipt: Receipt = {
      id: d.id,
      createdAt: d.createdAt.toISOString(),
      paidAt: d.paidAt?.toISOString() ?? null,
      businessName: d.business.name,
      district: d.business.district,
      category: d.business.category,
      units: d.units,
      amountKurus: d.amountKurus,
      // Kayıtlı komisyon (havuz aktarımında 0); toBusiness ondan türetilir.
      commissionKurus: d.commissionKurus,
      toBusinessKurus: b.amountKurus - d.commissionKurus,
      usedUnits,
      remainingUnits: d.remainingUnits,
      status: d.status,
    };
    return receipt;
  });
}
