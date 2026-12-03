import { issueChallenge, refreshChallengeCode, type ChallengeDeps, type ChallengePurpose, type ChallengeRow, type Fail, type Issued } from "./challenge.js";
import { CODE_RESEND_SECONDS } from "./sms-code.js";
import type { Channel } from "./channel.js";

export type LoginUser = {
  id: string;
  passwordHash: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  twoFactorEnabled: boolean;
  email: string | null;
  emailVerifiedAt: Date | null;
  twoFactorChannel: Channel;
  /** Kayıt akışında e-posta adımına geçilmiş (REGISTER_EMAIL challenge'ı açılmış) ama e-posta henüz doğrulanmamış. */
  emailPending: boolean;
};

/** Kayıtta açılıp telefonu henüz doğrulanmamış hesap (eski şifreli hesaplar 2FA kapalı olduğundan bu değildir). */
export function isPendingVerification(u: Pick<LoginUser, "passwordHash" | "phone" | "phoneVerifiedAt" | "twoFactorEnabled">): boolean {
  return !!u.passwordHash && !!u.phone && !u.phoneVerifiedAt && u.twoFactorEnabled;
}

export type LoginStep = { purpose: ChallengePurpose; channel: Channel; destination: string };

/**
 * Doğru şifreden sonra: kod gerekir mi, hangi amaçla ve hangi kanala?
 * Yarım kalan kayıt eksik adımdan devam eder (telefon → e-posta); 2FA kodu twoFactorChannel'a gider.
 * Telefonu doğrulanmış ama e-postası doğrulanmamış eski hesaplar (emailPending=false) etkilenmez.
 */
export function loginStep(u: LoginUser): LoginStep | null {
  if (u.phone && isPendingVerification(u)) return { purpose: "REGISTER", channel: "SMS", destination: u.phone };
  if (u.emailPending && u.email && !u.emailVerifiedAt && u.phoneVerifiedAt) {
    return { purpose: "REGISTER_EMAIL", channel: "EMAIL", destination: u.email };
  }
  if (u.twoFactorEnabled && u.phoneVerifiedAt && u.phone) {
    if (u.twoFactorChannel === "EMAIL" && u.email && u.emailVerifiedAt) return { purpose: "LOGIN", channel: "EMAIL", destination: u.email };
    return { purpose: "LOGIN", channel: "SMS", destination: u.phone };
  }
  return null;
}

export type LoginDeps = {
  challenge: ChallengeDeps;
  verifyPassword: (password: string, hash: string) => Promise<boolean>;
  /** Kullanıcı için açık (tüketilmemiş, süresi dolmamış) en son challenge. */
  findOpenChallenge: (userId: string, purpose: ChallengePurpose) => Promise<ChallengeRow | null>;
  /** true ise 60 sn dolmadan giriş tekrarında yeni kod (yalnızca geliştirme sahte sağlayıcı). */
  devRefresh: boolean;
};

export type LoginOutcome =
  | { kind: "invalid" }
  | { kind: "token" }
  | { kind: "mfa"; issued: Issued; reused: boolean; purpose: ChallengePurpose }
  | { kind: "fail"; fail: Fail };

/** Şifre doğrulanır; yanlışsa hiçbir kod gönderilmez. */
export async function runLogin(d: LoginDeps, user: LoginUser | null, password: string): Promise<LoginOutcome> {
  if (!user || !user.passwordHash || !(await d.verifyPassword(password, user.passwordHash))) {
    return { kind: "invalid" };
  }
  const step = loginStep(user);
  if (!step) return { kind: "token" };
  const { purpose, channel, destination } = step;

  const open = await d.findOpenChallenge(user.id, purpose);
  const nowMs = (d.challenge.now ?? (() => new Date()))().getTime();
  // Yalnızca aynı kanal/adresteki açık challenge yeniden kullanılır (kullanıcı kanalı değiştirdiyse yeni kod gider).
  if (open && open.channel === channel && open.destination === destination && nowMs - open.lastSentAt.getTime() < CODE_RESEND_SECONDS * 1000) {
    if (d.devRefresh) {
      const r = await refreshChallengeCode(d.challenge, open);
      return r.ok ? { kind: "mfa", issued: r, reused: false, purpose } : { kind: "fail", fail: r };
    }
    // 60 sn içinde tekrar giriş: yeni kod gitmez, mevcut challenge kullanılır.
    return {
      kind: "mfa",
      issued: {
        ok: true,
        challengeId: open.id,
        purpose,
        channel,
        destination,
        expiresIn: Math.max(1, Math.ceil((open.expiresAt.getTime() - nowMs) / 1000)),
        code: "",
      },
      reused: true,
      purpose,
    };
  }
  const r = await issueChallenge(d.challenge, { userId: user.id, purpose, channel, destination });
  return r.ok ? { kind: "mfa", issued: r, reused: false, purpose } : { kind: "fail", fail: r };
}
