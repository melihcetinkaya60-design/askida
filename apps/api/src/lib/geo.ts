import { now } from "./clock.js";

/** İki koordinat arası mesafe (km). Pilot ölçeğinde PostGIS'e gerek yok. */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** İstanbul saatine göre bugünün başlangıcı (günlük kota için). */
export function startOfTodayIstanbul(at: Date = now()): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(at);
  return new Date(`${ymd}T00:00:00+03:00`);
}

/** İstanbul saatine göre ayın başlangıcı. `month` verilirse "YYYY-MM" ayı. */
export function startOfMonthIstanbul(at: Date = now(), month?: string): Date {
  const ym = month ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(at).slice(0, 7);
  return new Date(`${ym}-01T00:00:00+03:00`);
}

/** "YYYY-MM" ayının bir sonraki ayının başlangıcı (İstanbul). */
export function startOfNextMonthIstanbul(month: string): Date {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return startOfMonthIstanbul(undefined, next);
}
