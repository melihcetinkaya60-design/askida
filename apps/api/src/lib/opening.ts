import { DAY_KEYS, type OpeningHours } from "@askida/shared";

const WEEKDAY_TO_KEY: Record<string, (typeof DAY_KEYS)[number]> = { Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri", Sat: "sat", Sun: "sun" };
const fmt = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Istanbul", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/**
 * Şu an açıksa bugünkü (gece yarısını geçiyorsa yarına sarkan) kapanış anı; kapalıysa ya da saat yoksa null.
 * İstanbul sabit UTC+3 olduğundan tarih +03:00 ile kurulur.
 */
export function closesAtOf(hours: OpeningHours, at: Date): Date | null {
  const p = fmt.formatToParts(at);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  const today = WEEKDAY_TO_KEY[g("weekday")];
  if (!today) return null;
  const m = Number(g("hour")) * 60 + Number(g("minute"));
  const ymd = `${g("year")}-${g("month")}-${g("day")}`;
  const midnight = new Date(`${ymd}T00:00:00+03:00`).getTime();
  const at_ = (minutes: number) => new Date(midnight + minutes * 60_000);
  const yesterday = DAY_KEYS[(DAY_KEYS.indexOf(today) + 6) % 7]!;

  for (const [open, close] of hours[today] ?? []) {
    const o = toMin(open), c = toMin(close);
    if (o < c && m >= o && m < c) return at_(c);
    if (o > c && m >= o) return at_(c + 24 * 60);
  }
  for (const [open, close] of hours[yesterday] ?? []) {
    const o = toMin(open), c = toMin(close);
    if (o > c && m < c) return at_(c);
  }
  return null;
}
