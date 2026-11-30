import { now as clockNow } from "./clock.js";
import { locativeTr, upperTr, type Category } from "@askida/shared";

const ist = (d: Date) => {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return { y: g("year"), m: g("month"), d: g("day"), h: g("hour") };
};

/** İstanbul takvim gününü sayıya çevirir (gün farkı için). */
const dayNumber = (d: Date) => {
  const { y, m, d: day } = ist(d);
  return Math.floor(Date.UTC(y, m - 1, day) / 86_400_000);
};

/** "YYYY-MM-DD" (İstanbul günü). */
export function istanbulDay(d: Date): string {
  const { y, m, d: day } = ist(d);
  return `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Kesin saati gün dilimine yuvarlar: 05–12 sabah, 12–17 öğleden sonra, 17–22 akşam, 22–05 gece.
 * Aynı gün: "bu sabah", "bugün öğleden sonra", "bu akşam", "bu gece"; dün: "dün ..."; daha eski: "{n} gün önce".
 */
export function dayPartLabel(at: Date, now: Date = clockNow()): string {
  const diff = dayNumber(now) - dayNumber(at);
  if (diff >= 2) return `${diff} gün önce`;
  const h = ist(at).h;
  const part = h >= 5 && h < 12 ? "sabah" : h >= 12 && h < 17 ? "öğleden sonra" : h >= 17 && h < 22 ? "akşam" : "gece";
  if (diff <= 0) return part === "öğleden sonra" ? "bugün öğleden sonra" : `bu ${part}`;
  return `dün ${part}`;
}

/** Hikâye cümlesi; ihtiyaç sahibi hakkında hiçbir şey içermez. */
export function storyText(label: string, district: string, category: Category): string {
  const what = category === "FOOD" ? "biri sıcak bir porsiyon aldı." : "biri ihtiyacı olan bir giyim ürününe kavuştu.";
  const sentence = `${label} ${locativeTr(district)} ${what}`;
  return upperTr(sentence.charAt(0)) + sentence.slice(1);
}
