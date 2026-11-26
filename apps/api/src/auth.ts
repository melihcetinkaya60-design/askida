import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import fjwt from "@fastify/jwt";
import fp from "fastify-plugin";
import { env } from "./env.js";

export type Role = "DONOR" | "BUSINESS_OWNER" | "CASHIER" | "ADMIN";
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
    requireStaff: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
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
  });

  /** Kasiyer veya işletme sahibi; token'daki businessId zorunlu. */
  app.decorate("requireStaff", async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Giriş yapmanız gerekiyor" });
    }
    const { role, businessId } = req.user;
    if (!businessId || (role !== "CASHIER" && role !== "BUSINESS_OWNER")) {
      return reply.code(403).send({ error: "Bu işlem için işletme yetkisi gerekiyor" });
    }
  });
});
