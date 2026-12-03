import type { AuthResponse } from "@askida/shared";

// TODO: paylaşılan paketteki MfaChallengeResponse / isMfaChallenge / SecurityInfo hazır olunca oradan al.
export type MfaPurpose = "REGISTER" | "LOGIN" | "DISABLE_2FA" | "ADD_PHONE";

export type MfaChallenge = {
  challengeId: string;
  phoneMasked: string;
  expiresIn: number;
  devCode?: string;
};

export type SecurityInfo = { phone: string | null; phoneVerified: boolean; twoFactorEnabled: boolean };

export function isMfaChallenge(r: unknown): r is MfaChallenge {
  return typeof r === "object" && r !== null && typeof (r as { challengeId?: unknown }).challengeId === "string";
}

export function isAuthResponse(r: unknown): r is AuthResponse {
  return typeof r === "object" && r !== null && typeof (r as { token?: unknown }).token === "string";
}

const KEY = "askida.mfa";

export type PendingMfa = MfaChallenge & { purpose: MfaPurpose; returnTo?: string };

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
