import { useEffect, useState } from 'react';

import { getDemoClock } from '@/lib/api';

/**
 * Demo saati (sunucunun "şimdi"si ileri alınmışken) geri sayımlar sunucuyla uyumlu olsun diye
 * istemci saatine eklenen fark. Demo kapalıysa 0 kalır.
 */
let offsetMs = 0;

export const serverNow = () => Date.now() + offsetMs;
export const setServerOffsetMinutes = (m: number) => {
  offsetMs = m * 60_000;
};
export const serverOffsetMinutes = () => Math.round(offsetMs / 60_000);

/** Açılışta bir kez dene; demo kapalıysa (404) sessizce geç. */
export function syncServerClock(): void {
  getDemoClock()
    .then((c) => setServerOffsetMinutes(c.offsetMinutes))
    .catch(() => {});
}

/** `active` iken her `ms`'de bir yenilenen "sunucu şimdisi" (ms). */
export function useNow(ms = 1000, active = true): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(serverNow()), ms);
    return () => clearInterval(t);
  }, [ms, active]);
  return now;
}

/** 00:42:10 ya da 42:10 biçimi. */
export function countdownLabel(msLeft: number): string {
  const s = Math.max(0, Math.floor(msLeft / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}
