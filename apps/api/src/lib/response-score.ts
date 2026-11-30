import { prisma } from "../db.js";
import { now } from "./clock.js";

export const RESPONSE_WINDOW_DAYS = 30;

/** Teslim oranı: USED / (USED + EXPIRED), 0-100 tam sayı; ayırma yoksa null. */
export function computeResponseScore(used: number, expired: number): number | null {
  const total = used + expired;
  return total <= 0 ? null : Math.round((used / total) * 100);
}

/**
 * Son 30 günde (now() tabanlı) işletmelerin ayırma teslim oranı. Tek sorgu; süresi geçmiş ama henüz
 * "EXPIRED"a çevrilmemiş ACTIVE kayıtlar da kaçırılmış sayılır (lazy sona erme).
 */
export async function loadResponseScores(businessIds: string[], at: Date = now()): Promise<Map<string, number | null>> {
  const out = new Map<string, number | null>(businessIds.map((id) => [id, null]));
  if (businessIds.length === 0) return out;
  const since = new Date(at.getTime() - RESPONSE_WINDOW_DAYS * 86_400_000);
  const rows = await prisma.hold.groupBy({
    by: ["businessId", "status"],
    where: {
      businessId: { in: businessIds },
      createdAt: { gte: since },
      OR: [{ status: { in: ["USED", "EXPIRED"] } }, { status: "ACTIVE", expiresAt: { lte: at } }],
    },
    _count: { _all: true },
  });
  const used = new Map<string, number>();
  const missed = new Map<string, number>();
  for (const r of rows) {
    const m = r.status === "USED" ? used : missed;
    m.set(r.businessId, (m.get(r.businessId) ?? 0) + r._count._all);
  }
  for (const id of businessIds) out.set(id, computeResponseScore(used.get(id) ?? 0, missed.get(id) ?? 0));
  return out;
}
