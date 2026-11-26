import type { FastifyInstance } from "fastify";
import { loginSchema, registerSchema } from "@askida/shared";
import { prisma } from "../db.js";
import { hashPassword, verifyPassword } from "../lib/password.js";

export async function authRoutes(app: FastifyInstance) {
  // Bağışçı kaydı (iş planı: e-posta veya telefon ile standart kayıt).
  app.post("/auth/register", async (req, reply) => {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bilgi", details: body.error.flatten() });

    const exists = await prisma.user.findUnique({ where: { email: body.data.email } });
    if (exists) return reply.code(409).send({ error: "Bu e-posta zaten kayıtlı" });

    const user = await prisma.user.create({
      data: { name: body.data.name, email: body.data.email, passwordHash: await hashPassword(body.data.password) },
    });
    const token = app.jwt.sign({ sub: user.id, role: user.role, businessId: user.businessId });
    return reply.code(201).send({ token, user: { id: user.id, name: user.name, role: user.role } });
  });

  app.post("/auth/login", async (req, reply) => {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bilgi" });

    const user = await prisma.user.findUnique({ where: { email: body.data.email } });
    // Kullanıcı yok / şifre yanlış ayrımı yapılmaz (hesap tahmini engellenir).
    if (!user || !(await verifyPassword(body.data.password, user.passwordHash))) {
      return reply.code(401).send({ error: "E-posta veya şifre hatalı" });
    }
    const token = app.jwt.sign({ sub: user.id, role: user.role, businessId: user.businessId });
    return { token, user: { id: user.id, name: user.name, role: user.role, businessId: user.businessId } };
  });

  app.get("/auth/me", { preHandler: app.authenticate }, async (req, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: { id: true, name: true, email: true, role: true, businessId: true },
    });
    if (!user) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    return user;
  });
}
