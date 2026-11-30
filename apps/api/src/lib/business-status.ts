import type { BusinessStatus, ListingPhase } from "@askida/shared";

/** "Az kaldı" eşiği: availableNow bundan azsa LOW. */
export const FULL_THRESHOLD = 3;

/**
 * Kart durumu. Öncelik: CLOSED (saat dışı; çalışma saati bilinmiyorsa açık sayılır) > SOLD_OUT (0)
 * > DISCOUNT (son saat indirimli ilan var) > LOW (1-2) > FULL (3+).
 * availableNow aktif ayırmalar düşülmüş sayıdır.
 */
export function computeBusinessStatus(input: {
  openNow: boolean | null;
  availableNow: number;
  listings: { phase: ListingPhase; quantity: number; cancelled: boolean }[];
}): BusinessStatus {
  if (input.openNow === false) return "CLOSED";
  if (input.availableNow <= 0) return "SOLD_OUT";
  if (input.listings.some((l) => !l.cancelled && l.quantity > 0 && l.phase === "DISCOUNT")) return "DISCOUNT";
  return input.availableNow >= FULL_THRESHOLD ? "FULL" : "LOW";
}
