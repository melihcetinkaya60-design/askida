import type { Role } from "../auth.js";

/** Yetki kararları: saf fonksiyonlar (rol/işletme bilgisi veritabanından okunmuş olmalı, token'dan değil). */
export type Decision = { ok: true } | { ok: false; status: 401 | 403 | 404; error: string };

type Actor = { role: Role; businessId: string | null } | null;

const INVALID_SESSION = "Oturum geçersiz, lütfen tekrar giriş yapın";

export function adminDecision(u: Actor): Decision {
  if (!u) return { ok: false, status: 401, error: INVALID_SESSION };
  if (u.role !== "ADMIN") return { ok: false, status: 403, error: "Bu işlem yalnızca yöneticiler içindir" };
  return { ok: true };
}

/** İşletme sahibi + bağlı işletme. */
export function ownerDecision(u: Actor): Decision {
  if (!u) return { ok: false, status: 401, error: INVALID_SESSION };
  if (u.role !== "BUSINESS_OWNER" || !u.businessId) {
    return { ok: false, status: 403, error: "Bu işlemi yalnızca işletme sahibi yapabilir" };
  }
  return { ok: true };
}

/**
 * Kasiyer kaldırma kuralları: kendini kaldıramaz (403); hedef sahibin kendi işletmesinde
 * bir kasiyer olmalı (aksi halde 404; başka işletmenin varlığı sızdırılmaz).
 */
export function staffRemovalDecision(
  owner: { id: string; businessId: string },
  target: { id: string; role: Role; businessId: string | null } | null,
  targetId: string,
): Decision {
  if (targetId === owner.id) return { ok: false, status: 403, error: "Kendi hesabınızı kaldıramazsınız" };
  if (!target || target.businessId !== owner.businessId || target.role !== "CASHIER") {
    return { ok: false, status: 404, error: "Kasiyer bulunamadı" };
  }
  return { ok: true };
}

export type AdminBusinessStatus = "pending" | "active" | "inactive";

export function businessReviewStatus(b: { active: boolean; approvedAt: Date | null; rejectedReason: string | null }): AdminBusinessStatus {
  if (b.active) return "active";
  if (b.approvedAt || b.rejectedReason) return "inactive";
  return "pending";
}
