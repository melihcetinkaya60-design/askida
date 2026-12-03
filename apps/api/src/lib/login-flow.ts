import { issueChallenge, refreshChallengeCode, type ChallengeDeps, type ChallengePurpose, type ChallengeRow, type Fail, type Issued } from "./challenge.js";
import { CODE_RESEND_SECONDS } from "./sms-code.js";

export type LoginUser = {
  id: string;
  passwordHash: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  twoFactorEnabled: boolean;
};

/** Kayıtta açılıp telefonu henüz doğrulanmamış hesap (eski şifreli hesaplar 2FA kapalı olduğundan bu değildir). */
export function isPendingVerification(u: Pick<LoginUser, "passwordHash" | "phone" | "phoneVerifiedAt" | "twoFactorEnabled">): boolean {
  return !!u.passwordHash && !!u.phone && !u.phoneVerifiedAt && u.twoFactorEnabled;
}

/** Doğru şifreden sonra: SMS gerekir mi ve hangi amaçla? */
export function loginStep(u: LoginUser): ChallengePurpose | null {
  if (!u.phone) return null;
  if (isPendingVerification(u)) return "REGISTER";
  if (u.twoFactorEnabled && u.phoneVerifiedAt) return "LOGIN";
  return null;
}

export type LoginDeps = {
  challenge: ChallengeDeps;
  verifyPassword: (password: string, hash: string) => Promise<boolean>;
  /** Kullanıcı için açık (tüketilmemiş, süresi dolmamış) en son challenge. */
  findOpenChallenge: (userId: string, purpose: ChallengePurpose) => Promise<ChallengeRow | null>;
  /** true ise 60 sn dolmadan giriş tekrarında yeni kod (yalnızca geliştirme sahte SMS). */
  devRefresh: boolean;
};

export type LoginOutcome =
  | { kind: "invalid" }
  | { kind: "token" }
  | { kind: "mfa"; issued: Issued; reused: boolean; purpose: ChallengePurpose }
  | { kind: "fail"; fail: Fail };

/** Şifre doğrulanır; yanlışsa hiçbir SMS gönderilmez. */
export async function runLogin(d: LoginDeps, user: LoginUser | null, password: string): Promise<LoginOutcome> {
  if (!user || !user.passwordHash || !(await d.verifyPassword(password, user.passwordHash))) {
    return { kind: "invalid" };
  }
  const purpose = loginStep(user);
  if (!purpose || !user.phone) return { kind: "token" };

  const open = await d.findOpenChallenge(user.id, purpose);
  const nowMs = (d.challenge.now ?? (() => new Date()))().getTime();
  if (open && nowMs - open.lastSentAt.getTime() < CODE_RESEND_SECONDS * 1000) {
    if (d.devRefresh) {
      const r = await refreshChallengeCode(d.challenge, open);
      return r.ok ? { kind: "mfa", issued: r, reused: false, purpose } : { kind: "fail", fail: r };
    }
    // 60 sn içinde tekrar giriş: yeni SMS gitmez, mevcut challenge kullanılır.
    return {
      kind: "mfa",
      issued: { ok: true, challengeId: open.id, phone: open.phone, expiresIn: Math.max(1, Math.ceil((open.expiresAt.getTime() - nowMs) / 1000)), code: "" },
      reused: true,
      purpose,
    };
  }
  const r = await issueChallenge(d.challenge, { userId: user.id, purpose, phone: user.phone });
  return r.ok ? { kind: "mfa", issued: r, reused: false, purpose } : { kind: "fail", fail: r };
}
