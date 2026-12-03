import { randomUUID } from "node:crypto";
import {
  CODE_MAX_ATTEMPTS,
  CODE_RESEND_SECONDS,
  CODE_TTL_SECONDS,
  codeMatches,
  generateCode,
  hashCode,
} from "./sms-code.js";
import type { Channel } from "./channel.js";

export type ChallengePurpose = "REGISTER" | "LOGIN" | "DISABLE_2FA" | "ADD_PHONE" | "REGISTER_EMAIL" | "ADD_EMAIL";

/** Kod ekranının adımı: telefon (kayıt), e-posta (kayıt / ekleme / değiştirme), giriş (+ 2FA kapatma, telefon ekleme). */
export function stepOf(purpose: ChallengePurpose): "PHONE" | "EMAIL" | "LOGIN" {
  if (purpose === "REGISTER") return "PHONE";
  if (purpose === "REGISTER_EMAIL" || purpose === "ADD_EMAIL") return "EMAIL";
  return "LOGIN";
}

/** Kanal değiştirilebilen amaçlar: yalnızca oturum açma ve 2FA kapatma (kayıt/e-posta doğrulama kendi kanalında kalır). */
const SWITCHABLE: ChallengePurpose[] = ["LOGIN", "DISABLE_2FA"];

export type ChallengeRow = {
  id: string;
  userId: string;
  purpose: ChallengePurpose;
  channel: Channel;
  /** SMS'te E.164 telefon, e-postada e-posta adresi. */
  destination: string;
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
  rotateCode(
    id: string,
    data: { codeHash: string; expiresAt: Date; lastSentAt: Date; channel?: Channel; destination?: string },
  ): Promise<number>;
}

export type ChallengeDeps = {
  store: ChallengeStore;
  secret: string;
  /** Kodu kanala göre gönderir (SMS ya da e-posta). */
  send: (channel: Channel, destination: string, text: string) => Promise<void>;
  /** Kanal + adres başına saatlik gönderim sınırı; izin yoksa false. */
  allowSend: (channel: Channel, destination: string) => boolean;
  now?: () => Date;
};

export type Fail = { ok: false; status: 400 | 410 | 429; error: string };

export type Issued = {
  ok: true;
  challengeId: string;
  purpose: ChallengePurpose;
  channel: Channel;
  destination: string;
  expiresIn: number;
  /** Yalnızca çağıran devCode göstermeye karar verirse kullanılır. */
  code: string;
};

const nowOf = (d: ChallengeDeps) => (d.now ?? (() => new Date()))();
const smsText = (code: string) => `Askıda doğrulama kodunuz: ${code}`;

/** Yeni challenge açar (önceki açık olanları tüketir) ve SMS gönderir. */
export async function issueChallenge(
  d: ChallengeDeps,
  args: { userId: string; purpose: ChallengePurpose; channel: Channel; destination: string },
): Promise<Issued | Fail> {
  if (!d.allowSend(args.channel, args.destination)) {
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
    channel: args.channel,
    destination: args.destination,
    codeHash: hashCode(code, args.destination, d.secret),
    expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
    attempts: 0,
    consumedAt: null,
    lastSentAt: now,
    createdAt: now,
  });
  await d.send(args.channel, args.destination, smsText(code));
  return { ok: true, challengeId: id, purpose: args.purpose, channel: args.channel, destination: args.destination, expiresIn: CODE_TTL_SECONDS, code };
}

export type ResendOpts = {
  /** İstenen kanal; boşsa challenge'ın kanalı. */
  channel?: Channel;
  /** Kullanıcının o kanaldaki DOĞRULANMIŞ adresi; yoksa null (kanal değiştirilemez). */
  resolveDestination?: (userId: string, channel: Channel) => Promise<string | null>;
};

/** Aynı challenge için yeni kod gönderir. Aynı kanalda 60 sn kuralı; kanal değişiminde yalnızca doğrulanmış kanala geçilir. */
export async function resendChallenge(d: ChallengeDeps, challengeId: string, opts: ResendOpts = {}): Promise<Issued | Fail> {
  const c = await d.store.findById(challengeId);
  if (!c) return { ok: false, status: 400, error: "Geçersiz doğrulama isteği" };
  const now = nowOf(d);
  // Tüketilmiş ya da açılalı 1 saatten fazla olan challenge yeniden gönderilemez.
  if (c.consumedAt || now.getTime() - c.createdAt.getTime() > 3600 * 1000) {
    return { ok: false, status: 410, error: "Doğrulama süresi doldu, lütfen baştan başlayın" };
  }
  let channel = c.channel;
  let destination = c.destination;
  const switching = !!opts.channel && opts.channel !== c.channel;
  if (switching) {
    if (!SWITCHABLE.includes(c.purpose)) {
      return { ok: false, status: 400, error: "Bu işlemde kod kanalı değiştirilemez" };
    }
    const target = opts.channel!;
    const dest = opts.resolveDestination ? await opts.resolveDestination(c.userId, target) : null;
    if (!dest) {
      return {
        ok: false,
        status: 400,
        error: target === "EMAIL" ? "E-posta adresiniz doğrulanmamış; kod e-postayla gönderilemez" : "Telefon numaranız doğrulanmamış; kod SMS ile gönderilemez",
      };
    }
    channel = target;
    destination = dest;
  } else if (now.getTime() - c.lastSentAt.getTime() < CODE_RESEND_SECONDS * 1000) {
    // 60 sn kuralı kanal başınadır: kanal değişiminde bekleme yok, saatlik sınır yine geçerli.
    return { ok: false, status: 429, error: "Lütfen yeni kod için biraz bekleyin" };
  }
  if (!d.allowSend(channel, destination)) {
    return { ok: false, status: 429, error: "Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin" };
  }
  const code = generateCode();
  const n = await d.store.rotateCode(c.id, {
    codeHash: hashCode(code, destination, d.secret),
    expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
    lastSentAt: now,
    ...(switching && { channel, destination }),
  });
  if (n === 0) return { ok: false, status: 410, error: "Doğrulama süresi doldu, lütfen baştan başlayın" };
  await d.send(channel, destination, smsText(code));
  return { ok: true, challengeId: c.id, purpose: c.purpose, channel, destination, expiresIn: CODE_TTL_SECONDS, code };
}

/** Geliştirmede 60 sn beklemeden aynı challenge'a yeni kod yazar (giriş tekrarında devCode için). */
export async function refreshChallengeCode(d: ChallengeDeps, c: ChallengeRow): Promise<Issued | Fail> {
  if (!d.allowSend(c.channel, c.destination)) {
    return { ok: false, status: 429, error: "Çok fazla deneme yaptınız, lütfen daha sonra tekrar deneyin" };
  }
  const now = nowOf(d);
  const code = generateCode();
  const n = await d.store.rotateCode(c.id, {
    codeHash: hashCode(code, c.destination, d.secret),
    expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
    lastSentAt: now,
  });
  if (n === 0) return { ok: false, status: 410, error: "Doğrulama süresi doldu, lütfen baştan başlayın" };
  await d.send(c.channel, c.destination, smsText(code));
  return { ok: true, challengeId: c.id, purpose: c.purpose, channel: c.channel, destination: c.destination, expiresIn: CODE_TTL_SECONDS, code };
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
  if (!codeMatches(c.codeHash, args.code, c.destination, d.secret)) {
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
