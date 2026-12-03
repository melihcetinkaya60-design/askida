import { prisma } from "../db.js";
import { env } from "../env.js";
import { createRateLimiter } from "./memory.js";
import { mockSmsProvider, type SmsProvider } from "../sms/provider.js";
import { mockEmailProvider, type EmailProvider } from "../email/provider.js";
import { CODE_MAX_PER_HOUR } from "./sms-code.js";
import type { ChallengeDeps, ChallengeRow, ChallengeStore } from "./challenge.js";

// Şimdilik tek sağlayıcı var (mock); env.ts production'da mock'u reddeder.
export const sms: SmsProvider = mockSmsProvider;
export const email: EmailProvider = mockEmailProvider;

// Kanal + adres başına saatte en fazla 5 kod (bellek içi; kayıt, giriş ve yeniden gönderme birlikte).
const sendLimiter = createRateLimiter(CODE_MAX_PER_HOUR, 3600 * 1000);

export const prismaChallengeStore: ChallengeStore = {
  async create(row) {
    await prisma.authChallenge.create({ data: row });
  },
  async findById(id) {
    return (await prisma.authChallenge.findUnique({ where: { id } })) as ChallengeRow | null;
  },
  async consumeOpen(userId, purpose, now) {
    await prisma.authChallenge.updateMany({ where: { userId, purpose, consumedAt: null }, data: { consumedAt: now } });
  },
  async consumeIfOpen(id, now) {
    return (await prisma.authChallenge.updateMany({ where: { id, consumedAt: null }, data: { consumedAt: now } })).count;
  },
  async incrementAttempts(id) {
    return (await prisma.authChallenge.update({ where: { id }, data: { attempts: { increment: 1 } }, select: { attempts: true } })).attempts;
  },
  async rotateCode(id, data) {
    return (await prisma.authChallenge.updateMany({ where: { id, consumedAt: null }, data: { ...data, attempts: 0 } })).count;
  },
};

export const challengeDeps: ChallengeDeps = {
  store: prismaChallengeStore,
  secret: env.JWT_SECRET,
  send: (channel, destination, text) =>
    channel === "EMAIL" ? email.send(destination, "Askıda doğrulama kodunuz", text) : sms.send(destination, text),
  allowSend: (channel, destination) => sendLimiter.take(`${channel}:${destination}`),
};
