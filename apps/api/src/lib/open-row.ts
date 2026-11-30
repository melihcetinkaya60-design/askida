import { isOpenAt, openingHoursSchema, type OpeningHours } from "@askida/shared";

/** DB'deki serbest JSON çalışma saatini güvenle değerlendirir; biçim bozuksa/boşsa null (bilinmiyor). */
export function isOpenAtRow(raw: unknown, at: Date): boolean | null {
  if (raw == null) return null;
  const p = openingHoursSchema.safeParse(raw);
  return p.success ? isOpenAt(p.data as OpeningHours, at) : null;
}
