import type { FastifyInstance } from "fastify";
import { changePasswordSchema, emailChangeSchema, setTwoFactorSchema, updateMeSchema, type LoginMethods, type SecurityInfo } from "@askida/shared";
import { prisma } from "../db.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { createRateLimiter } from "../lib/memory.js";
import { buildUserExport } from "../lib/user-export.js";
import { now } from "../lib/clock.js";
import { issueChallenge } from "../lib/challenge.js";
import { challengeDeps } from "../lib/challenge-store.js";
import { maskPhone } from "../lib/sms-code.js";
import { maskDestination, maskEmail } from "../lib/channel.js";
import { challengeBody, purgePending, toAuthUser, verifiedDestination } from "./auth.js";

// Şifre denemesi: kullanıcı başına 15 dakikada 5 (bellek içi).
const passwordLimiter = createRateLimiter(5, 15 * 60 * 1000);

export async function accountRoutes(app: FastifyInstance) {
  // Profil: ad ve hikâye paylaşımı varsayılanı. Rol / e-posta / telefon değiştirilemez.
  app.patch("/me", { preHandler: app.authenticate }, async (req, reply) => {
    const body = updateMeSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const user = await prisma.user.update({
      where: { id: req.user.sub },
      data: {
        ...(body.data.name !== undefined && { name: body.data.name }),
        ...(body.data.storyConsentDefault !== undefined && { storyConsentDefault: body.data.storyConsentDefault }),
      },
    });
    return toAuthUser(user);
  });

  app.post("/me/password", { preHandler: app.authenticate }, async (req, reply) => {
    const body = changePasswordSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const user = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { id: true, passwordHash: true } });
    if (!user) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    if (!user.passwordHash) return reply.code(409).send({ error: "Bu hesapta şifre yok; giriş telefon veya Apple/Google ile yapılıyor" });
    if (!passwordLimiter.take(user.id)) {
      return reply.code(429).send({ error: "Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin" });
    }
    // verifyPassword zamanlama-güvenli karşılaştırma kullanır.
    if (!(await verifyPassword(body.data.current, user.passwordHash))) {
      return reply.code(400).send({ error: "Mevcut şifre hatalı" });
    }
    if (body.data.current === body.data.next) {
      return reply.code(400).send({ error: "Yeni şifre mevcut şifreden farklı olmalı" });
    }
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.data.next) } });
    req.log.info({ userId: user.id }, "şifre değiştirildi");
    return reply.code(204).send();
  });

  type SecUser = { phone: string | null; phoneVerifiedAt: Date | null; email: string | null; emailVerifiedAt: Date | null; twoFactorEnabled: boolean; twoFactorChannel: "SMS" | "EMAIL" };
  const securityInfo = (u: SecUser, over: Partial<Pick<SecUser, "twoFactorEnabled" | "twoFactorChannel">> = {}): SecurityInfo => ({
    phone: u.phone ? maskPhone(u.phone) : null,
    phoneVerified: !!u.phoneVerifiedAt,
    twoFactorEnabled: over.twoFactorEnabled ?? u.twoFactorEnabled,
    email: u.email ? maskEmail(u.email) : null,
    emailVerified: !!u.emailVerifiedAt,
    twoFactorChannel: over.twoFactorChannel ?? u.twoFactorChannel,
  });

  // İki adımlı doğrulama durumu; telefon ve e-posta maskeli döner.
  app.get("/me/security", { preHandler: app.authenticate }, async (req, reply) => {
    const u = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: { phone: true, phoneVerifiedAt: true, email: true, emailVerifiedAt: true, twoFactorEnabled: true, twoFactorChannel: true },
    });
    if (!u) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    return securityInfo(u);
  });

  // `channel`: kodun geleceği kanal (e-posta doğrulanmış olmalı). `enabled`: açmak için telefon doğrulanmış olmalı;
  // kapatmak kod ister (yanıttaki challengeId → POST /auth/verify; kod seçili kanala gider).
  app.post("/me/2fa", { preHandler: app.authenticate }, async (req, reply) => {
    const body = setTwoFactorSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bilgi" });
    let u = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!u) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });

    const { channel, enabled } = body.data;
    if (channel && channel !== u.twoFactorChannel) {
      if (!(await verifiedDestination(u.id, channel))) {
        return reply.code(409).send({
          error: channel === "EMAIL" ? "Kodu e-postayla almak için önce e-postanızı doğrulamalısınız" : "Kodu SMS ile almak için önce telefon numaranızı doğrulamalısınız",
        });
      }
      u = await prisma.user.update({ where: { id: u.id }, data: { twoFactorChannel: channel } });
    }
    if (enabled === undefined) return securityInfo(u);

    if (enabled) {
      if (!u.phone || !u.phoneVerifiedAt) {
        return reply.code(409).send({ error: "İki adımlı doğrulama için önce telefon numaranızı doğrulamalısınız" });
      }
      if (!u.twoFactorEnabled) u = await prisma.user.update({ where: { id: u.id }, data: { twoFactorEnabled: true } });
      return securityInfo(u);
    }
    if (!u.twoFactorEnabled) return securityInfo(u);
    // Seçili kanalın doğrulanmış adresine kod gider; hiçbiri yoksa doğrudan kapat.
    const wantEmail = u.twoFactorChannel === "EMAIL";
    const emailDest = await verifiedDestination(u.id, "EMAIL");
    const phoneDest = await verifiedDestination(u.id, "SMS");
    const target = wantEmail && emailDest ? { channel: "EMAIL" as const, destination: emailDest } : phoneDest ? { channel: "SMS" as const, destination: phoneDest } : null;
    if (!target) {
      u = await prisma.user.update({ where: { id: u.id }, data: { twoFactorEnabled: false } });
      return securityInfo(u);
    }
    const issued = await issueChallenge(challengeDeps, { userId: u.id, purpose: "DISABLE_2FA", ...target });
    if (!issued.ok) return reply.code(issued.status).send({ error: issued.error });
    req.log.info({ userId: u.id, channel: target.channel, to: maskDestination(target.channel, target.destination) }, "2FA kapatma kodu gönderildi");
    return challengeBody(issued);
  });

  // Mevcut ama doğrulanmamış e-postayı doğrulat (eski hesaplar; Ayarlar → Güvenlik → "E-postanı doğrula").
  app.post("/me/email/verify-start", { preHandler: app.authenticate }, async (req, reply) => {
    const u = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { id: true, email: true, emailVerifiedAt: true } });
    if (!u) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    if (!u.email) return reply.code(409).send({ error: "Hesabınızda e-posta yok; önce bir e-posta ekleyin" });
    if (u.emailVerifiedAt) return reply.code(409).send({ error: "E-postanız zaten doğrulanmış" });
    const issued = await issueChallenge(challengeDeps, { userId: u.id, purpose: "ADD_EMAIL", channel: "EMAIL", destination: u.email });
    if (!issued.ok) return reply.code(issued.status).send({ error: issued.error });
    req.log.info({ userId: u.id, to: maskEmail(u.email) }, "e-posta doğrulama kodu gönderildi");
    return challengeBody(issued);
  });

  // E-posta değiştir / ekle: kod YENİ adrese gider; adres yalnızca doğrulanınca (POST /auth/verify) değişir.
  app.post("/me/email/change", { preHandler: app.authenticate }, async (req, reply) => {
    const body = emailChangeSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const u = await prisma.user.findUnique({ where: { id: req.user.sub }, select: { id: true, email: true, emailVerifiedAt: true } });
    if (!u) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    const email = body.data.email;
    if (u.email === email && u.emailVerifiedAt) return reply.code(409).send({ error: "Bu e-posta zaten hesabınızda doğrulanmış" });
    const other = await prisma.user.findUnique({ where: { email } });
    if (other && other.id !== u.id && !(await purgePending(other))) {
      return reply.code(409).send({ error: "Bu e-posta başka bir hesapta kayıtlı" });
    }
    const issued = await issueChallenge(challengeDeps, { userId: u.id, purpose: "ADD_EMAIL", channel: "EMAIL", destination: email });
    if (!issued.ok) return reply.code(issued.status).send({ error: issued.error });
    req.log.info({ userId: u.id, to: maskEmail(email) }, "e-posta değişikliği kodu gönderildi");
    return challengeBody(issued);
  });

  app.get("/me/login-methods", { preHandler: app.authenticate }, async (req, reply) => {
    const u = await prisma.user.findUnique({
      where: { id: req.user.sub },
      select: { email: true, phone: true, appleSub: true, googleSub: true, passwordHash: true },
    });
    if (!u) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    const res: LoginMethods = {
      email: !!u.email,
      phone: !!u.phone,
      apple: !!u.appleSub,
      google: !!u.googleSub,
      password: !!u.passwordHash,
    };
    return res;
  });

  // KVKK: yalnızca çağıranın kendi verisi. Tüm sorgular userId ile sınırlıdır.
  app.get("/me/export", { preHandler: app.authenticate }, async (req, reply) => {
    const userId = req.user.sub;
    const [user, donations, reservations, notifications, badges, certificates] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true, storyConsentDefault: true, notificationPrefs: true },
      }),
      prisma.donation.findMany({
        where: { donorId: userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true, createdAt: true, paidAt: true, units: true, amountKurus: true, commissionKurus: true, status: true,
          remainingUnits: true, poolConsent: true, storyConsent: true,
          business: { select: { name: true, district: true } },
          _count: { select: { redemptions: true } },
        },
      }),
      prisma.reservation.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true, createdAt: true, quantity: true, amountKurus: true, status: true, pickedUpAt: true,
          listing: { select: { title: true } }, business: { select: { name: true } },
        },
      }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 1000,
        select: { id: true, type: true, title: true, body: true, readAt: true, createdAt: true },
      }),
      prisma.userBadge.findMany({ where: { userId }, select: { key: true, earnedAt: true } }),
      prisma.certificate.findMany({
        where: { userId },
        select: { code: true, displayName: true, totalUnits: true, usedUnits: true, districts: true, issuedAt: true, revokedAt: true },
      }),
    ]);
    if (!user) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    req.log.info({ userId }, "veri dışa aktarımı");
    return buildUserExport({ exportedAt: now(), user, donations, reservations, notifications, badges, certificates });
  });
}
