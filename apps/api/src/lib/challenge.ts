import { randomUUID } from "node:crypto";
import {
  CODE_MAX_ATTEMPTS,
  CODE_RESEND_SECONDS,
  CODE_TTL_SECONDS,
  codeMatches,
  generateCode,
  hashCode,
} from "./sms-code.js";

export type ChallengePurpose = "REGISTER" | "LOGIN" | "DISABLE_2FA" | "ADD_PHONE";

export type ChallengeRow = {
  id: string;
  userId: string;
  purpose: ChallengePurpose;
  phone: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  lastSentAt: Date;
  createdAt: Date;
};

/** Depolama soyutlaması: Prisma gerçeklemesi routes/auth.ts'te, testlerde bellek içi. */
export interface ChallengeStore {
  create(row: ChallengeRow): Promise<void>;
  findById(id: string): Promise<ChallengeRow | null>;
  /** Aynı kullanıcı+amaçtaki tüketilmemiş challenge'ları tüketir. */
  consumeOpen(userId: string, purpose: ChallengePurpose, now: Date): Promise<void>;
  /** Yalnızca consumedAt null ise tüketir; tüketilen satır sayısını döner (atomik). */
  consumeIfOpen(id: string, now: Date): Promise<number>;
  /** Hatalı deneme sayacını artırır, yeni değeri döner. */
  incrementAttempts(id: string): Promise<number>;
  /** Yeni kod: hash, süre, gönderim zamanı; deneme sayacı sıfırlanır. Tüketilmişse 0 döner. */
  rotateCode(id: string, data: { codeHash: string; expiresAt: Date; lastSentAt: Date }): Promise<number>;
}

export type ChallengeDeps = {
  store: ChallengeStore;
  secret: string;
  /** SMS gönderir (telefon, metin). */
  send: (phone: string, text: string) => Promise<void>;
  /** Telefon başına saatlik gönderim sınırı; izin yoksa false. */
  allowSend: (phone: string) => boolean;
  now?: () => Date;
};

export type Fail = { ok: false; status: 400 | 410 | 429; error: string };

export type Issued = {
  ok: true;
  challengeId: string;
  phone: string;
  expiresIn: number;
  /** Yalnızca çağıran devCode göstermeye karar verirse kullanılır. */
  code: string;
};

const nowOf = (d: ChallengeDeps) => (d.now ?? (() => new Date()))();
const smsText = (code: string) => `Askıda doğrulama kodunuz: ${code}`;

/** Yeni challenge açar (önceki açık olanları tüketir) ve SMS gönderir. */
export async function issueChallenge(
  d: ChallengeDeps,
  args: { userId: string; purpose: ChallengePurpose; phone: string },
): Promise<Issued | Fail> {
  if (!d.allowSend(args.phone)) {
    return { ok: false, status: 429, error: "Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin" };
  }
  const now = nowOf(d);
  const code = generateCode();
  await d.store.consumeOpen(args.userId, args.purpose, now);
  const id = randomUUID();
  await d.store.create({
    id,
    userId: args.userId,
    purpose: args.purpose,
    phone: args.phone,
    codeHash: hashCode(code, args.phone, d.secret),
    expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
    attempts: 0,
    consumedAt: null,
    lastSentAt: now,
    createdAt: now,
  });
  await d.send(args.phone, smsText(code));
  return { ok: true, challengeId: id, phone: args.phone, expiresIn: CODE_TTL_SECONDS, code };
}

/** Aynı challenge için yeni kod gönderir (60 sn kuralı). */
export async function resendChallenge(d: ChallengeDeps, challengeId: string): Promise<Issued | Fail> {
  const c = await d.store.findById(challengeId);
  if (!c) return { ok: false, status: 400, error: "Geçersiz doğrulama isteği" };
  const now = nowOf(d);
  // Tüketilmiş ya da açılalı 1 saatten fazla olan challenge yeniden gönderilemez.
  if (c.consumedAt || now.getTime() - c.createdAt.getTime() > 3600 * 1000) {
    return { ok: false, status: 410, error: "Doğrulama süresi doldu, lütfen baştan başlayın" };
  }
  if (now.getTime() - c.lastSentAt.getTime() < CODE_RESEND_SECONDS * 1000) {
    return { ok: false, status: 429, error: "Lütfen yeni kod için biraz bekleyin" };
  }
  if (!d.allowSend(c.phone)) {
    return { ok: false, status: 429, error: "Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin" };
  }
  const code = generateCode();
  const n = await d.store.rotateCode(c.id, {
    codeHash: hashCode(code, c.phone, d.secret),
    expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
    lastSentAt: now,
  });
  if (n === 0) return { ok: false, status: 410, error: "Doğrulama süresi doldu, lütfen baştan başlayın" };
  await d.send(c.phone, smsText(code));
  return { ok: true, challengeId: c.id, phone: c.phone, expiresIn: CODE_TTL_SECONDS, code };
}

/** Geliştirmede 60 sn beklemeden aynı challenge'a yeni kod yazar (giriş tekrarında devCode için). */
export async function refreshChallengeCode(d: ChallengeDeps, c: ChallengeRow): Promise<Issued | Fail> {
  if (!d.allowSend(c.phone)) {
    return { ok: false, status: 429, error: "Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin" };
  }
  const now = nowOf(d);
  const code = generateCode();
  const n = await d.store.rotateCode(c.id, {
    codeHash: hashCode(code, c.phone, d.secret),
    expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
    lastSentAt: now,
  });
  if (n === 0) return { ok: false, status: 410, error: "Doğrulama süresi doldu, lütfen baştan başlayın" };
  await d.send(c.phone, smsText(code));
  return { ok: true, challengeId: c.id, phone: c.phone, expiresIn: CODE_TTL_SECONDS, code };
}

export type Verified = { ok: true; challenge: ChallengeRow };

/** Kodu doğrular; başarıda challenge atomik olarak tüketilir (tek kullanım). */
export async function verifyChallenge(
  d: ChallengeDeps,
  args: { challengeId: string; code: string },
): Promise<Verified | Fail> {
  const c = await d.store.findById(args.challengeId);
  if (!c) return { ok: false, status: 400, error: "Geçersiz doğrulama isteği" };
  const now = nowOf(d);
  const expired: Fail = { ok: false, status: 410, error: "Kodun süresi doldu, yeni kod isteyin" };
  if (c.consumedAt) return { ok: false, status: 410, error: "Bu kod artık geçerli değil, yeni kod isteyin" };
  if (c.expiresAt.getTime() <= now.getTime()) return expired;
  if (c.attempts >= CODE_MAX_ATTEMPTS) {
    await d.store.consumeIfOpen(c.id, now);
    return { ok: false, status: 429, error: "Çok fazla hatalı deneme, yeni kod isteyin" };
  }
  if (!codeMatches(c.codeHash, args.code, c.phone, d.secret)) {
    const attempts = await d.store.incrementAttempts(c.id);
    if (attempts >= CODE_MAX_ATTEMPTS) {
      await d.store.consumeIfOpen(c.id, now);
      return { ok: false, status: 429, error: "Çok fazla hatalı deneme, yeni kod isteyin" };
    }
    return { ok: false, status: 400, error: "Kod hatalı" };
  }
  // Atomik tüketim: eşzamanlı iki doğrulamadan yalnızca biri geçer.
  const n = await d.store.consumeIfOpen(c.id, now);
  if (n === 0) return { ok: false, status: 410, error: "Bu kod artık geçerli değil, yeni kod isteyin" };
  return { ok: true, challenge: c };
}
