import { randomInt } from "node:crypto";
import { HOLD_MINUTES, type HoldStatus } from "@askida/shared";

export function holdExpiresAt(at: Date): Date {
  return new Date(at.getTime() + HOLD_MINUTES * 60_000);
}

/** Lazy sona erme: ACTIVE kayıt süresi geçtiyse etkin durum EXPIRED'dır. */
export function effectiveHoldStatus(h: { status: HoldStatus; expiresAt: Date }, at: Date): HoldStatus {
  return h.status === "ACTIVE" && h.expiresAt.getTime() <= at.getTime() ? "EXPIRED" : h.status;
}

export function isHoldActive(h: { status: HoldStatus; expiresAt: Date }, at: Date): boolean {
  return effectiveHoldStatus(h, at) === "ACTIVE";
}

/** 6 haneli kod; işletmenin kullanımdaki aktif kodlarıyla çakışmaz. Üretilemezse null. */
export function generateHoldCode(taken: Set<string>, rand: (n: number) => number = randomInt): string | null {
  for (let i = 0; i < 50; i++) {
    const c = String(rand(1_000_000)).padStart(6, "0");
    if (!taken.has(c)) return c;
  }
  return null;
}
