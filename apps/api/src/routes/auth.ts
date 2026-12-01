import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { Prisma, type User } from "@prisma/client";
import {
  businessRegisterSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  registerSchema,
  socialLoginSchema,
  type AuthResponse,
  type AuthUser,
  type OtpRequestResponse,
} from "@askida/shared";
import { z } from "zod";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { mockSmsProvider, type SmsProvider } from "../sms/provider.js";

const OTP_TTL_SECONDS = 300;
const OTP_RESEND_SECONDS = 60;
const OTP_MAX_PER_HOUR = 5;
const OTP_MAX_ATTEMPTS = 5;

// Şimdilik tek sağlayıcı var (mock); env.ts production'da mock'u reddeder.
const sms: SmsProvider = mockSmsProvider;

export async function toAuthUser(user: User): Promise<AuthUser> {
  let businessActive: boolean | undefined;
  if (user.businessId) {
    const b = await prisma.business.findUnique({ where: { id: user.businessId }, select: { active: true } });
    businessActive = b?.active ?? false;
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    businessId: user.businessId,
    ...(businessActive !== undefined && { businessActive }),
    storyConsentDefault: user.storyConsentDefault,
  };
}

export async function buildAuthResponse(app: FastifyInstance, user: User): Promise<AuthResponse> {
  const token = app.jwt.sign({ sub: user.id, role: user.role, businessId: user.businessId });
  return { token, user: await toAuthUser(user) };
}

function otpHash(code: string, phone: string): Buffer {
  return createHmac("sha256", env.JWT_SECRET + phone).update(code).digest();
}

/** Türkçe karakterleri sadeleştirip URL-güvenli kısa kimlik üretir. */
function slugify(name: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  const base = name
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (c) => map[c])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
  const rand = Array.from(randomBytes(4), (b) => (b % 36).toString(36)).join("");
  return `${base || "isletme"}-${rand}`;
}

export async function authRoutes(app: FastifyInstance) {
  // Bağışçı kaydı (e-posta + şifre).
  app.post("/auth/register", async (req, reply) => {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bilgi", details: body.error.flatten() });

    const exists = await prisma.user.findUnique({ where: { email: body.data.email } });
    if (exists) return reply.code(409).send({ error: "Bu e-posta zaten kayıtlı" });

    const user = await prisma.user.create({
      data: { name: body.data.name, email: body.data.email, passwordHash: await hashPassword(body.data.password) },
    });
    return reply.code(201).send(await buildAuthResponse(app, user));
  });

  app.post("/auth/login", async (req, reply) => {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bilgi" });

    const user = await prisma.user.findUnique({ where: { email: body.data.email } });
    // Kullanıcı yok / şifre yok / şifre yanlış ayrımı yapılmaz (hesap tahmini engellenir).
    if (!user || !user.passwordHash || !(await verifyPassword(body.data.password, user.passwordHash))) {
      return reply.code(401).send({ error: "E-posta veya şifre hatalı" });
    }
    return buildAuthResponse(app, user);
  });

  app.get("/auth/me", { preHandler: app.authenticate }, async (req, reply) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    return toAuthUser(user);
  });

  // Hesap silme (App Store 5.1.1(v)). Bağışçı: muhasebe kayıtları anonimleştirilir, kişisel veri silinir.
  app.delete("/me", { preHandler: app.authenticate }, async (req, reply) => {
    const body = z.object({ confirm: z.literal("SİL") }).safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Onay için SİL yazmalısınız" });

    const userId = req.user.sub;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return reply.code(404).send({ error: "Kullanıcı bulunamadı" });
    if (user.role !== "DONOR") {
      return reply.code(409).send({ error: "İşletme hesapları destek üzerinden silinir: destek@askida.app" });
    }

    // TODO(yayın öncesi): Sign in with Apple kullanan hesaplarda Apple belirteçleri iptal edilmeli
    // (App Store gereği). Gerçek girişte Apple refresh token'ı saklanmalı; silmede
    // https://appleid.apple.com/auth/revoke çağrılmalı (client_secret = ES256 JWT, token_type_hint=refresh_token).
    // Şu an sosyal giriş mock modunda, gerçek token yok; ağ çağrısı yapılmıyor.
    if (user.appleSub) {
      req.log.warn({ userId }, "Apple belirteç iptali beklemede (mock mod, TODO)");
    }

    await prisma.$transaction([
      prisma.donation.updateMany({ where: { donorId: userId }, data: { donorId: null } }),
      prisma.reservation.updateMany({ where: { userId }, data: { userId: null } }),
      prisma.certificate.updateMany({ where: { userId }, data: { userId: null, revokedAt: new Date() } }),
      prisma.notification.deleteMany({ where: { userId } }),
      ...(user.phone ? [prisma.otpCode.deleteMany({ where: { phone: user.phone } })] : []),
      prisma.user.delete({ where: { id: userId } }),
    ]);
    return reply.code(204).send();
  });

  // ---- Telefon + SMS kodu ----
  // TODO(yayın öncesi): SMS pompalama (SMS pumping) koruması için IP başına hız sınırı gerekli;
  // şu an yalnızca telefon başına sınır var.
  app.post("/auth/otp/request", async (req, reply) => {
    const body = otpRequestSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const phone = body.data.phone;
    const now = new Date();

    const recent = await prisma.otpCode.findFirst({
      where: { phone, consumedAt: null, createdAt: { gt: new Date(now.getTime() - OTP_RESEND_SECONDS * 1000) } },
      select: { id: true },
    });
    if (recent) return reply.code(429).send({ error: "Lütfen yeni kod için biraz bekleyin" });

    const lastHour = await prisma.otpCode.count({
      where: { phone, createdAt: { gt: new Date(now.getTime() - 3600 * 1000) } },
    });
    if (lastHour >= OTP_MAX_PER_HOUR) {
      return reply.code(429).send({ error: "Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin" });
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    await prisma.$transaction([
      prisma.otpCode.updateMany({ where: { phone, consumedAt: null }, data: { consumedAt: now } }),
      prisma.otpCode.create({
        data: {
          phone,
          codeHash: otpHash(code, phone).toString("hex"),
          expiresAt: new Date(now.getTime() + OTP_TTL_SECONDS * 1000),
        },
      }),
    ]);
    await sms.send(phone, `Askıda doğrulama kodunuz: ${code}`);

    const res: OtpRequestResponse = { expiresIn: OTP_TTL_SECONDS };
    if (env.SMS_PROVIDER === "mock" && env.NODE_ENV !== "production") res.devCode = code;
    return res;
  });

  app.post("/auth/otp/verify", async (req, reply) => {
    const body = otpVerifySchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const { phone, code, name } = body.data;
    const now = new Date();

    const otp = await prisma.otpCode.findFirst({
      where: { phone, consumedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
    });
    if (!otp) return reply.code(400).send({ error: "Kodun süresi doldu, yeni kod isteyin" });

    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      await prisma.otpCode.updateMany({ where: { id: otp.id, consumedAt: null }, data: { consumedAt: now } });
      return reply.code(429).send({ error: "Çok fazla hatalı deneme, yeni kod isteyin" });
    }

    const expected = Buffer.from(otp.codeHash, "hex");
    const actual = otpHash(code, phone);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      await prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      return reply.code(400).send({ error: "Kod hatalı" });
    }

    // Atomik tüketim: aynı kodla eşzamanlı iki doğrulamadan yalnızca biri geçer.
    const consumed = await prisma.otpCode.updateMany({
      where: { id: otp.id, consumedAt: null },
      data: { consumedAt: now },
    });
    if (consumed.count === 0) return reply.code(400).send({ error: "Kodun süresi doldu, yeni kod isteyin" });

    let user = await prisma.user.findUnique({ where: { phone } });
    let created = false;
    if (!user) {
      try {
        user = await prisma.user.create({ data: { phone, name: name ?? "Askıda kullanıcısı", role: "DONOR" } });
        created = true;
      } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
        user = await prisma.user.findUniqueOrThrow({ where: { phone } });
      }
    }
    return reply.code(created ? 201 : 200).send(await buildAuthResponse(app, user));
  });

  // ---- Apple / Google ----
  app.post("/auth/social", async (req, reply) => {
    const body = socialLoginSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bilgi" });
    const { provider, idToken, name } = body.data;

    // TODO(gerçek doğrulama): SOCIAL_AUTH_MODE=real eklendiğinde idToken burada doğrulanmalı:
    //  - Apple: JWT imzası https://appleid.apple.com/auth/keys (JWKS) ile, iss=https://appleid.apple.com,
    //    aud = iOS bundle id, exp kontrolü; sub ve email claim'leri kullanılır.
    //  - E-posta ile mevcut hesaba bağlamadan önce: Google'da email_verified === true zorunlu; Apple e-postaları doğrulanmıştır.
    //  - Google: imza Google sertifikalarıyla (https://www.googleapis.com/oauth2/v3/certs),
    //    iss=accounts.google.com, aud = izin verilen client id'leri, email_verified=true.
    // Şimdilik ağ çağrısı yok; yalnızca mock modu.
    if (env.SOCIAL_AUTH_MODE !== "mock" || !idToken.startsWith("mock:")) {
      return reply.code(501).send({ error: "Bu giriş yöntemi henüz etkin değil" });
    }
    const email = idToken.slice("mock:".length).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply.code(400).send({ error: "Geçersiz bilgi" });
    const sub = "mock-" + email;
    const subField = provider === "apple" ? "appleSub" : "googleSub";

    let user = await prisma.user.findUnique({ where: provider === "apple" ? { appleSub: sub } : { googleSub: sub } });
    let created = false;
    // Daha önce (hatalı) bağlanmış sub'lar da staff/admin hesabına giriş vermez.
    if (user && user.role !== "DONOR") {
      return reply.code(409).send({ error: "Bu e-posta bir işletme hesabına ait. Lütfen e-posta ve şifre ile giriş yapın." });
    }
    if (!user) {
      const byEmail = await prisma.user.findUnique({ where: { email } });
      if (byEmail && byEmail.role !== "DONOR") {
        // Hesap devralmayı önle: işletme/admin hesapları sosyal girişle bağlanamaz.
        return reply.code(409).send({ error: "Bu e-posta bir işletme hesabına ait. Lütfen e-posta ve şifre ile giriş yapın." });
      }
      // Mock modda e-posta doğrulanmış sayılır (yalnızca geliştirme). Gerçek modda yalnızca
      // sağlayıcı e-postayı doğrulanmış bildiriyorsa bağlanmalı.
      const emailVerified = true;
      if (byEmail && !emailVerified) {
        return reply.code(409).send({ error: "E-posta doğrulanamadı. Lütfen e-posta ve şifre ile giriş yapın." });
      }
      if (byEmail) {
        user = await prisma.user.update({ where: { id: byEmail.id }, data: { [subField]: sub } });
      } else {
        try {
          user = await prisma.user.create({
            data: { email, name: name ?? email.split("@")[0], role: "DONOR", [subField]: sub },
          });
          created = true;
        } catch (err) {
          if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
          user = await prisma.user.findUniqueOrThrow({ where: { email } });
        }
      }
    }
    return reply.code(created ? 201 : 200).send(await buildAuthResponse(app, user));
  });

  // ---- İşletme kaydı (admin onayına kadar active=false) ----
  app.post("/auth/business/register", async (req, reply) => {
    const body = businessRegisterSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const { owner, business } = body.data;

    const [emailTaken, taxTaken, phoneTaken] = await Promise.all([
      prisma.user.findUnique({ where: { email: owner.email }, select: { id: true } }),
      prisma.business.findUnique({ where: { taxNumber: business.taxNumber }, select: { id: true } }),
      owner.phone ? prisma.user.findUnique({ where: { phone: owner.phone }, select: { id: true } }) : null,
    ]);
    if (emailTaken) return reply.code(409).send({ error: "Bu e-posta zaten kayıtlı" });
    if (taxTaken) return reply.code(409).send({ error: "Bu vergi / T.C. kimlik numarası zaten kayıtlı" });
    if (phoneTaken) return reply.code(409).send({ error: "Bu telefon numarası zaten kayıtlı" });

    const passwordHash = await hashPassword(owner.password);
    try {
      const user = await prisma.$transaction(async (tx) => {
        const biz = await tx.business.create({
          data: {
            name: business.name,
            taxNumber: business.taxNumber,
            category: business.category,
            kind: business.category === "CLOTHING" ? "GIYIM" : "LOKANTA",
            district: business.district,
            address: business.address,
            lat: business.lat,
            lng: business.lng,
            unitPriceKurus: business.unitPriceKurus,
            balanceUnits: 0,
            active: false,
            qrSlug: slugify(business.name),
          },
        });
        return tx.user.create({
          data: {
            name: owner.name,
            email: owner.email,
            phone: owner.phone ?? null,
            passwordHash,
            role: "BUSINESS_OWNER",
            businessId: biz.id,
          },
        });
      });
      return reply.code(201).send(await buildAuthResponse(app, user));
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        return reply.code(409).send({ error: "Bu bilgilerle zaten bir kayıt var" });
      }
      throw err;
    }
  });
}
