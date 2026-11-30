/**
 * Tek "şimdi" kaynağı. İş kurallarındaki zaman hesapları (ilan aşaması, açık/kapalı, ayırma süresi,
 * günlük kota, "bugün" istatistikleri) new Date() yerine now() kullanır.
 * Demo ofseti yalnızca demo modu etkinken uygulanır; aksi halde now() gerçek saattir.
 * DB'nin createdAt varsayılanları gerçek saatte kalır.
 */
let enabled = false;
let offsetMinutes = 0;

/** server.ts açılışta çağırır: DEMO_MODE && NODE_ENV !== "production". */
export function enableDemoClock(on: boolean): void {
  enabled = on;
  if (!on) offsetMinutes = 0;
}

export function demoClockEnabled(): boolean {
  return enabled;
}

export function getDemoOffsetMinutes(): number {
  return enabled ? offsetMinutes : 0;
}

export function setDemoOffsetMinutes(minutes: number): number {
  if (!enabled) return 0;
  offsetMinutes = Math.max(0, Math.trunc(minutes));
  return offsetMinutes;
}

export function now(): Date {
  return new Date(Date.now() + getDemoOffsetMinutes() * 60_000);
}
