import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import fjwt from "@fastify/jwt";
import fp from "fastify-plugin";
import { prisma } from "./db.js";
import { env } from "./env.js";
import { adminDecision, ownerDecision } from "./lib/access.js";

const INVALID_SESSION = "Oturum geçersiz, lütfen tekrar giriş yapın";

export type Role = "DONOR" | "BUSINESS_OWNER" | "CASHIER" | "ADMIN" | "BENEFICIARY" | "CORPORATE";
export type TokenPayload = { sub: string; role: Role; businessId: string | null };

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: TokenPayload;
    user: TokenPayload;
  }
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    /** Yönetici; rol veritabanından okunur. */
    requireAdmin: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    /** İşletme sahibi; rol ve businessId veritabanından okunur, req.user.businessId doldurulur. */
    requireOwner: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireStaff: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    /** Uygulamalı ihtiyaç sahibi (BENEFICIARY + bağlı Beneficiary kaydı); req.beneficiaryId doldurulur. */
    requireBeneficiary: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    beneficiaryId: string | null;
  }
}

export const authPlugin = fp(async (app: FastifyInstance) => {
  await app.register(fjwt, { secret: env.JWT_SECRET, sign: { expiresIn: "7d" } });

  app.decorate("authenticate", async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Giriş yapmanız gerekiyor" });
    }
    // Silinmiş kullanıcının eski token'ı geçersiz sayılır.
    const exists = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { id: true } });
    if (!exists) return reply.code(401).send({ error: INVALID_SESSION });
  });

  app.decorateRequest("beneficiaryId", null);
  app.decorate("requireBeneficiary", async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Giriş yapmanız gerekiyor" });
    }
    const u = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { role: true, beneficiaryId: true } });
    if (!u) return reply.code(401).send({ error: INVALID_SESSION });
    if (u.role !== "BENEFICIARY" || !u.beneficiaryId) {
      return reply.code(403).send({ error: "Bu işlem yalnızca ihtiyaç sahibi hesapları içindir" });
    }
    req.beneficiaryId = u.beneficiaryId;
  });

  /** Kasiyer veya işletme sahibi; rol ve businessId token'a değil veritabanına göre doğrulanır. */
  app.decorate("requireStaff", async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Giriş yapmanız gerekiyor" });
    }
    const u = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { role: true, businessId: true } });
    if (!u) return reply.code(401).send({ error: INVALID_SESSION });
    const { role, businessId } = u;
    if (!businessId || (role !== "CASHIER" && role !== "BUSINESS_OWNER")) {
      return reply.code(403).send({ error: "Bu işlem için işletme yetkisi gerekiyor" });
    }
    req.user = { sub: req.user.sub, role, businessId };
  });

  app.decorate("requireAdmin", async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Giriş yapmanız gerekiyor" });
    }
    const u = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { role: true, businessId: true } });
    const d = adminDecision(u);
    if (!d.ok) return reply.code(d.status).send({ error: d.error });
    req.user = { sub: req.user.sub, role: "ADMIN", businessId: u!.businessId };
  });

  app.decorate("requireOwner", async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Giriş yapmanız gerekiyor" });
    }
    const u = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { role: true, businessId: true } });
    const d = ownerDecision(u);
    if (!d.ok) return reply.code(d.status).send({ error: d.error });
    req.user = { sub: req.user.sub, role: "BUSINESS_OWNER", businessId: u!.businessId };
  });
});
