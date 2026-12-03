import type { ChallengeRow } from "./challenge.js";

/** Doğrulanan challenge'ın kullanıcı satırına yazacağı alanlar (saf; DB'ye yazmak çağıranın işi). */
export type UserPatch = {
  phone?: string;
  phoneVerifiedAt?: Date;
  email?: string;
  emailVerifiedAt?: Date;
  twoFactorEnabled?: boolean;
};

export function patchFor(c: Pick<ChallengeRow, "purpose" | "destination">, now: Date): UserPatch {
  switch (c.purpose) {
    case "REGISTER":
      return { phoneVerifiedAt: now };
    case "REGISTER_EMAIL":
      return { emailVerifiedAt: now };
    // Yeni adres yalnızca doğrulanınca eskisinin yerine geçer (e-posta değiştirme / mevcut adresi doğrulama).
    case "ADD_EMAIL":
      return { email: c.destination, emailVerifiedAt: now };
    case "ADD_PHONE":
      return { phone: c.destination, phoneVerifiedAt: now };
    case "DISABLE_2FA":
      return { twoFactorEnabled: false };
    default:
      return {};
  }
}

/** Telefon doğrulandıktan sonra e-posta adımı gerekir mi? Gerekirse token verilmez. */
export function needsEmailStep(u: { email: string | null; emailVerifiedAt: Date | null }): boolean {
  return !!u.email && !u.emailVerifiedAt;
}
