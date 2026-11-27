import type { FastifyInstance } from "fastify";
import { corporateInquirySchema } from "@askida/shared";
import { prisma } from "../db.js";
import { createRateLimiter } from "../lib/memory.js";
import { hashIp } from "../lib/tc.js";

// IP başına saatte 5 başvuru (bellek içi; süreç yeniden başlayınca sıfırlanır).
const limiter = createRateLimiter(5, 60 * 60 * 1000);

export async function corporateRoutes(app: FastifyInstance) {
  app.post("/corporate-inquiries", async (req, reply) => {
    const body = corporateInquirySchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz başvuru", details: body.error.flatten() });
    if (!limiter.take(req.ip)) {
      return reply.code(429).send({ error: "Çok fazla başvuru gönderdiniz, lütfen daha sonra tekrar deneyin" });
    }
    const row = await prisma.corporateInquiry.create({
      data: { ...body.data, ipHash: hashIp(req.ip) },
      select: { id: true },
    });
    req.log.info({ inquiryId: row.id }, "kurumsal başvuru alındı");
    return reply.code(201).send({ id: row.id });
  });
}
