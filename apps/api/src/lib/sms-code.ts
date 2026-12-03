import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

/** SMS doğrulama kodları için ortak sabitler ve saf yardımcılar (OTP girişi ve AuthChallenge). */
export const CODE_TTL_SECONDS = 300;
export const CODE_RESEND_SECONDS = 60;
export const CODE_MAX_PER_HOUR = 5;
export const CODE_MAX_ATTEMPTS = 5;

/** 6 haneli, kriptografik rastgele kod. */
export function generateCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** HMAC-SHA256 özeti (hex). Anahtar: gizli + telefon. */
export function hashCode(code: string, phone: string, secret: string): string {
  return createHmac("sha256", secret + phone).update(code).digest("hex");
}

/** Zamanlama-güvenli karşılaştırma. */
export function codeMatches(storedHashHex: string, code: string, phone: string, secret: string): boolean {
  const expected = Buffer.from(storedHashHex, "hex");
  const actual = Buffer.from(hashCode(code, phone, secret), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** "+905321234567" → "+90 5•• ••• •• 67". Beklenmedik biçimde yalnızca son 2 hane gösterilir. */
export function maskPhone(phone: string): string {
  if (/^\+905\d{9}$/.test(phone)) return `+90 5•• ••• •• ${phone.slice(-2)}`;
  return `${"•".repeat(Math.max(0, phone.length - 2))}${phone.slice(-2)}`;
}

/** devCode yalnızca sahte SMS sağlayıcısında ve production dışında döner. */
export function devCodeAllowed(e: { SMS_PROVIDER: string; NODE_ENV: string }): boolean {
  return e.SMS_PROVIDER === "mock" && e.NODE_ENV !== "production";
}
