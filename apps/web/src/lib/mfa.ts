import { isMfaChallenge, type AuthResponse, type MfaChallengeResponse, type SecurityInfo } from "@askida/shared";

export { isMfaChallenge };
export type { MfaChallengeResponse, SecurityInfo };

export type MfaPurpose = "REGISTER" | "REGISTER_EMAIL" | "LOGIN" | "DISABLE_2FA" | "ADD_PHONE" | "ADD_EMAIL";

/** Sunucu challenge yanıtı (mfaRequired bayrağı olmadan saklanır). */
export type MfaChallenge = Omit<MfaChallengeResponse, "mfaRequired">;

export function isAuthResponse(r: unknown): r is AuthResponse {
  return typeof r === "object" && r !== null && typeof (r as { token?: unknown }).token === "string";
}

const KEY = "askida.mfa";

export type PendingMfa = MfaChallenge & { purpose: MfaPurpose; returnTo?: string };

/** challenge'ı (ör. ikinci adım ya da yeniden gönderim) saklanan oturumla değiştirir. */
export function replacePending(p: PendingMfa) {
  storePending(p);
}

/** Kod URL'ye konmaz; doğrulama sayfasına sessionStorage ile taşınır. */
export function storePending(p: PendingMfa) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* depolama yok — doğrulama sayfası boş açılır */
  }
}

export function readPending(): PendingMfa | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingMfa) : null;
  } catch {
    return null;
  }
}

export function clearPending() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* yok say */
  }
}
