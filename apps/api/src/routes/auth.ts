import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { Prisma, type User } from "@prisma/client";
import {
  businessRegisterSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  registerSchema,
  resendSchema,
  socialLoginSchema,
  verifySchema,
  type AuthResponse,
  type AuthUser,
  type MfaChallengeResponse,
  type OtpRequestResponse,
} from "@askida/shared";
import { z } from "zod";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { issueChallenge, resendChallenge, verifyChallenge, type Issued } from "../lib/challenge.js";
import { challengeDeps, sms } from "../lib/challenge-store.js";
import { isPendingVerification, runLogin } from "../lib/login-flow.js";
import { stepOf } from "../lib/challenge.js";
import { needsEmailStep, patchFor } from "../lib/verify-effects.js";
import { devCodeAllowedFor, maskDestination, type Channel } from "../lib/channel.js";
import { CODE_MAX_ATTEMPTS, CODE_MAX_PER_HOUR, CODE_RESEND_SECONDS, CODE_TTL_SECONDS, devCodeAllowed, hashCode, maskPhone } from "../lib/sms-code.js";

const OTP_TTL_SECONDS = CODE_TTL_SECONDS;
const OTP_RESEND_SECONDS = CODE_RESEND_SECONDS;
const OTP_MAX_PER_HOUR = CODE_MAX_PER_HOUR;
const OTP_MAX_ATTEMPTS = CODE_MAX_ATTEMPTS;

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
    phoneVerified: !!user.phoneVerifiedAt,
    emailVerified: !!user.emailVerifiedAt,
    twoFactorEnabled: user.twoFactorEnabled,
  };
}

export async function buildAuthResponse(app: FastifyInstance, user: User): Promise<AuthResponse> {
  const token = app.jwt.sign({ sub: user.id, role: user.role, businessId: user.businessId });
  return { token, user: await toAuthUser(user) };
}

function otpHash(code: string, phone: string): Buffer {
  return Buffer.from(hashCode(code, phone, env.JWT_SECRET), "hex");
}

/** Kod beklenen yanıt gövdesi (hedef maskeli; devCode yalnızca geliştirmede ve ilgili sağlayıcı mock iken). */
export function challengeBody(i: Issued): MfaChallengeResponse {
  return {
    mfaRequired: true,
    challengeId: i.challengeId,
    channel: i.channel,
    destinationMasked: maskDestination(i.channel, i.destination),
    step: stepOf(i.purpose),
    ...(i.channel === "SMS" && { phoneMasked: maskPhone(i.destination) }),
    expiresIn: i.expiresIn,
    ...(i.code && devCodeAllowedFor(i.channel, env) && { devCode: i.code }),
  };
}

/** Kullanıcının bu kanaldaki doğrulanmış adresi (yoksa null). */
export async function verifiedDestination(userId: string, channel: Channel): Promise<string | null> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { phone: true, phoneVerifiedAt: true, email: true, emailVerifiedAt: true } });
  if (!u) return null;
  if (channel === "EMAIL") return u.email && u.emailVerifiedAt ? u.email : null;
  return u.phone && u.phoneVerifiedAt ? u.phone : null;
}

/** Kayıt akışı e-posta adımına geçmiş mi (REGISTER_EMAIL challenge'ı açılmış)? Eski hesaplarda hiç olmaz. */
async function registerEmailStarted(userId: string): Promise<boolean> {
  return (await prisma.authChallenge.count({ where: { userId, purpose: "REGISTER_EMAIL" } })) > 0;
}

/**
 * Kayıtta açılıp tamamlanmamış hesabı (ve işletmesini) siler: telefon doğrulanmamış ya da e-posta adımı yarım.
 * Başkasının doğrulanmış hesabına dokunmaz.
 */
export async function purgePending(u: User): Promise<boolean> {
  const incomplete =
    isPendingVerification(u) ||
    (!!u.passwordHash && !!u.email && !u.emailVerifiedAt && !!u.phoneVerifiedAt && (await registerEmailStarted(u.id)));
  if (!incomplete) return false;
  await prisma.$transaction(async (tx) => {
    await tx.user.deleteMany({ where: { id: u.id } });
    if (u.businessId) await tx.business.deleteMany({ where: { id: u.businessId, active: false } });
  });
  return true;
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
  // Bağışçı kaydı (e-posta + şifre + telefon). Hesap beklemede açılır; token SMS kodu doğrulanınca verilir.
  app.post("/auth/register", async (req, reply) => {
    const body = registerSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const { name, email, password, phone } = body.data;

    const [byEmail, byPhone] = await Promise.all([
      prisma.user.findUnique({ where: { email } }),
      prisma.user.findUnique({ where: { phone } }),
    ]);
    if (byEmail && !(await purgePending(byEmail))) return reply.code(409).send({ error: "Bu e-posta zaten kayıtlı" });
    if (byPhone && byPhone.id !== byEmail?.id && !(await purgePending(byPhone))) {
      return reply.code(409).send({ error: "Bu telefon numarası başka bir hesapta kayıtlı" });
    }

    let user: User;
    try {
      user = await prisma.user.create({
        data: { name, email, phone, passwordHash: await hashPassword(password), twoFactorEnabled: true },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        return reply.code(409).send({ error: "Bu e-posta veya telefon numarası zaten kayıtlı" });
      }
      throw err;
    }
    const issued = await issueChallenge(challengeDeps, { userId: user.id, purpose: "REGISTER", channel: "SMS", destination: phone });
    if (!issued.ok) return reply.code(issued.status).send({ error: issued.error });
    req.log.info({ userId: user.id, phone: maskPhone(phone) }, "kayıt doğrulama kodu gönderildi");
    return reply.code(201).send(challengeBody(issued));
  });

  app.post("/auth/login", async (req, reply) => {
    const body = loginSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: "Geçersiz bilgi" });

    const user = await prisma.user.findUnique({ where: { email: body.data.email } });
    const out = await runLogin(
      {
        challenge: challengeDeps,
        verifyPassword,
        devRefresh: devCodeAllowedFor("SMS", env) && devCodeAllowedFor("EMAIL", env),
        findOpenChallenge: async (userId, purpose) =>
          prisma.authChallenge.findFirst({
            where: { userId, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: "desc" },
          }),
      },
      user && { ...user, emailPending: !user.emailVerifiedAt && !!user.phoneVerifiedAt && !!user.passwordHash && (await registerEmailStarted(user.id)) },
      body.data.password,
    );
    // Kullanıcı yok / şifre yok / şifre yanlış ayrımı yapılmaz (hesap tahmini engellenir). SMS gönderilmez.
    if (out.kind === "invalid") return reply.code(401).send({ error: "E-posta veya şifre hatalı" });
    if (out.kind === "fail") return reply.code(out.fail.status).send({ error: out.fail.error });
    if (out.kind === "mfa") {
      req.log.info({ userId: user!.id, purpose: out.purpose, channel: out.issued.channel, to: maskDestination(out.issued.channel, out.issued.destination), reused: out.reused }, "giriş doğrulama kodu");
      return challengeBody(out.issued);
    }
    return buildAuthResponse(app, user!);
  });

  // Kodu doğrular: kayıt (telefon → e-posta), iki adımlı giriş, 2FA kapatma, telefon/e-posta ekleme.
  app.post("/auth/verify", async (req, reply) => {
    const body = verifySchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const res = await verifyChallenge(challengeDeps, body.data);
    if (!res.ok) return reply.code(res.status).send({ error: res.error });
    const c = res.challenge;

    const now = new Date();
    let user: User | null;
    try {
      if (c.purpose === "REGISTER_EMAIL") {
        const cur = await prisma.user.findUnique({ where: { id: c.userId }, select: { email: true } });
        if (!cur || cur.email !== c.destination) return reply.code(410).send({ error: "Hesap bulunamadı, lütfen baştan başlayın" });
      }
      const patch = patchFor(c, now);
      user = Object.keys(patch).length
        ? await prisma.user.update({ where: { id: c.userId }, data: patch })
        : await prisma.user.findUnique({ where: { id: c.userId } });
      if (user && c.purpose === "REGISTER" && needsEmailStep(user)) {
        // Telefon tamam; e-posta doğrulanmadan hesap açılmaz: ikinci challenge, token yok.
        const issued = await issueChallenge(challengeDeps, { userId: user.id, purpose: "REGISTER_EMAIL", channel: "EMAIL", destination: user.email! });
        if (!issued.ok) return reply.code(issued.status).send({ error: issued.error });
        req.log.info({ userId: user.id, to: maskDestination("EMAIL", user.email!) }, "kayıt e-posta kodu gönderildi");
        return challengeBody(issued);
      }
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError) {
        if (err.code === "P2025") return reply.code(410).send({ error: "Hesap bulunamadı, lütfen baştan başlayın" });
        if (err.code === "P2002") {
          return reply.code(409).send({
            error: c.purpose === "ADD_EMAIL" ? "Bu e-posta başka bir hesapta kayıtlı" : "Bu telefon numarası başka bir hesapta kayıtlı",
          });
        }
      }
      throw err;
    }
    if (!user) return reply.code(410).send({ error: "Hesap bulunamadı, lütfen baştan başlayın" });
    req.log.info({ userId: user.id, purpose: c.purpose }, "doğrulama kodu onaylandı");
    return buildAuthResponse(app, user);
  });

  app.post("/auth/resend", async (req, reply) => {
    const body = resendSchema.safeParse(req.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]?.message ?? "Geçersiz bilgi" });
    const r = await resendChallenge(challengeDeps, body.data.challengeId, { channel: body.data.channel, resolveDestination: verifiedDestination });
    if (!r.ok) return reply.code(r.status).send({ error: r.error });
    req.log.info({ channel: r.channel, to: maskDestination(r.channel, r.destination) }, "doğrulama kodu yeniden gönderildi");
    return challengeBody(r);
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
        user = await prisma.user.create({ data: { phone, name: name ?? "Askıda kullanıcısı", role: "DONOR", phoneVerifiedAt: now } });
        created = true;
      } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
        user = await prisma.user.findUniqueOrThrow({ where: { phone } });
      }
    }
    // SMS koduyla telefon sahipliği kanıtlandı.
    if (!user.phoneVerifiedAt) user = await prisma.user.update({ where: { id: user.id }, data: { phoneVerifiedAt: now } });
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
        user = await prisma.user.update({
          where: { id: byEmail.id },
          data: { [subField]: sub, ...(!byEmail.emailVerifiedAt && { emailVerifiedAt: new Date() }) },
        });
      } else {
        try {
          user = await prisma.user.create({
            data: { email, name: name ?? email.split("@")[0], role: "DONOR", [subField]: sub, emailVerifiedAt: new Date() },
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

    const [emailTaken, phoneTaken] = await Promise.all([
      prisma.user.findUnique({ where: { email: owner.email } }),
      prisma.user.findUnique({ where: { phone: owner.phone } }),
    ]);
    // Doğrulanmamış (beklemedeki) kayıtlar yeniden denemeyi engellemez; temizlenir.
    if (emailTaken && !(await purgePending(emailTaken))) return reply.code(409).send({ error: "Bu e-posta zaten kayıtlı" });
    // Önceki temizlik işletmeyi de silmiş olabilir; vergi no çakışması şimdi sorgulanır.
    const taxBiz = await prisma.business.findUnique({ where: { taxNumber: business.taxNumber }, select: { id: true } });
    if (taxBiz) {
      const taxOwner = await prisma.user.findFirst({ where: { businessId: taxBiz.id } });
      if (!taxOwner || !(await purgePending(taxOwner))) {
        return reply.code(409).send({ error: "Bu vergi / T.C. kimlik numarası zaten kayıtlı" });
      }
    }
    if (phoneTaken && phoneTaken.id !== emailTaken?.id && !(await purgePending(phoneTaken))) {
      return reply.code(409).send({ error: "Bu telefon numarası zaten kayıtlı" });
    }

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
            phone: owner.phone,
            passwordHash,
            role: "BUSINESS_OWNER",
            businessId: biz.id,
            twoFactorEnabled: true,
          },
        });
      });
      const issued = await issueChallenge(challengeDeps, { userId: user.id, purpose: "REGISTER", channel: "SMS", destination: owner.phone });
      if (!issued.ok) return reply.code(issued.status).send({ error: issued.error });
      req.log.info({ userId: user.id, phone: maskPhone(owner.phone) }, "işletme kaydı doğrulama kodu gönderildi");
      return reply.code(201).send(challengeBody(issued));
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        return reply.code(409).send({ error: "Bu bilgilerle zaten bir kayıt var" });
      }
      throw err;
    }
  });
}
