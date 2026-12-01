import { Platform, Linking } from 'react-native';
import { totalAvailable } from '@askida/shared';

import type { BusinessKind, BusinessStatus, BusinessX, DietTag, ListingX } from '@/lib/types-demo';

// ---- Tür (kind) ----

type KindMeta = { letter: string; color: string; label: string; unit: string; clothing: boolean };

const KINDS: Record<BusinessKind, KindMeta> = {
  LOKANTA: { letter: 'L', color: '#E8590C', label: 'Lokanta', unit: 'porsiyon', clothing: false },
  CORBACI: { letter: 'Ç', color: '#D9480F', label: 'Çorbacı', unit: 'porsiyon', clothing: false },
  FIRIN: { letter: 'F', color: '#B7791F', label: 'Fırın', unit: 'paket', clothing: false },
  KAFE: { letter: 'K', color: '#7C5A3C', label: 'Kafe', unit: 'porsiyon', clothing: false },
  PIDECI: { letter: 'P', color: '#C2410C', label: 'Pideci', unit: 'porsiyon', clothing: false },
  BUFE: { letter: 'B', color: '#A16207', label: 'Büfe', unit: 'porsiyon', clothing: false },
  GIYIM: { letter: 'G', color: '#C92A5B', label: 'Giyim', unit: 'parça', clothing: true },
  COCUK_GIYIM: { letter: 'Ç', color: '#E64980', label: 'Çocuk giyim', unit: 'parça', clothing: true },
  AYAKKABI: { letter: 'A', color: '#7048E8', label: 'Ayakkabı', unit: 'çift', clothing: true },
};

/** API `kind` vermiyorsa kategoriden türet. */
export function kindOf(b: Pick<BusinessX, 'kind' | 'category'>): BusinessKind {
  return b.kind ?? (b.category === 'CLOTHING' ? 'GIYIM' : 'LOKANTA');
}
export const kindMeta = (b: Pick<BusinessX, 'kind' | 'category'>): KindMeta => KINDS[kindOf(b)];

/** Bağış akışındaki hızlı tutarlar: işletme türüne göre birim adı. */
const QUICK_NOUN: Record<BusinessKind, string> = {
  LOKANTA: 'menü',
  CORBACI: 'çorba',
  FIRIN: 'simit-poğaça paketi',
  KAFE: 'sıcak içecek',
  PIDECI: 'pide',
  BUFE: 'tost menüsü',
  GIYIM: 'mont',
  COCUK_GIYIM: 'mont',
  AYAKKABI: 'çift ayakkabı',
};
export const quickAmounts = (b: Pick<BusinessX, 'kind' | 'category'>) => {
  const noun = QUICK_NOUN[kindOf(b)];
  return { noun, options: [1, 2, 3, 5].map((n) => ({ units: n, label: `${n} ${noun}` })) };
};

// ---- Durum ----

export function statusOf(b: BusinessX): BusinessStatus {
  if (b.status) return b.status;
  if (b.openNow === false) return 'CLOSED';
  const n = b.availableNow ?? totalAvailable(b);
  if (n <= 0) return 'SOLD_OUT';
  if (b.listings.some((l) => l.phase === 'DISCOUNT')) return 'DISCOUNT';
  return n >= 3 ? 'FULL' : 'LOW';
}

export const unitsOf = (b: BusinessX) => b.availableNow ?? totalAvailable(b);
export const isSoldOut = (b: BusinessX) => statusOf(b) === 'SOLD_OUT';
export const isClosed = (b: BusinessX) => statusOf(b) === 'CLOSED';
export const isOpenNow = (b: BusinessX) => statusOf(b) !== 'CLOSED' && b.openNow !== false;
/** Kapalı ya da tükenmiş kart soluk gösterilir ve bağışa/ayırmaya yönlendirmez. */
export const isDimmed = (b: BusinessX) => ['SOLD_OUT', 'CLOSED'].includes(statusOf(b));

export const activeListings = (b: BusinessX): ListingX[] => b.listings.filter((l) => !l.cancelled);
export const cancelledListings = (b: BusinessX): ListingX[] => b.listings.filter((l) => l.cancelled);

/** Son saat indirimli ilanın yüzdesi (birim bedeline göre); hesaplanamazsa null. */
export function discountPercent(b: BusinessX): number | null {
  const l = b.listings.find((x) => x.phase === 'DISCOUNT' && x.discountPriceKurus != null);
  if (!l || !b.unitPriceKurus || l.discountPriceKurus == null) return null;
  const pct = Math.round((1 - l.discountPriceKurus / b.unitPriceKurus) * 100);
  return pct > 0 && pct < 100 ? pct : null;
}

export type Tag = { label: string; bg: string; fg: string; strike?: boolean };
export const TAGS = {
  free: { label: 'Ücretsiz', bg: '#E6F6EA', fg: '#237A35' },
  mustard: { bg: '#FBEFC2', fg: '#7A5700' },
  clothing: { label: 'Giyim', bg: '#FDE8E8', fg: '#B42323' },
  soldOut: { label: 'Tükendi', bg: '#EEEDEB', fg: '#6B645C', strike: true },
  closed: { label: 'Kapalı', bg: '#EEEDEB', fg: '#6B645C' },
  new: { label: 'Yeni', bg: '#E3EFFF', fg: '#1C5FB8' },
} as const;

export function tagOf(b: BusinessX): Tag {
  const s = statusOf(b);
  if (s === 'SOLD_OUT') return TAGS.soldOut;
  if (s === 'CLOSED') return TAGS.closed;
  if (s === 'DISCOUNT') {
    const pct = discountPercent(b);
    return { ...TAGS.mustard, label: pct ? `%${pct} son saat` : 'Son saat' };
  }
  if (b.isNew) return TAGS.new;
  if (kindMeta(b).clothing) return TAGS.clothing;
  return TAGS.free;
}

/** Haritadaki pin rengi (durum). */
export function pinColor(b: BusinessX): string {
  switch (statusOf(b)) {
    case 'FULL':
      return '#2F9E44';
    case 'LOW':
      return '#F59F00';
    case 'DISCOUNT':
      return '#E8590C';
    case 'SOLD_OUT':
      return '#868E96';
    default:
      return '#ADB5BD';
  }
}

// ---- Metinler ----

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace('.', ',')} km`;
}

export const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });

/** "12 porsiyon · 250 m · 21:00'e kadar" */
export function metaLine(b: BusinessX): string {
  const parts = [`${unitsOf(b)} ${kindMeta(b).unit}`];
  if (b.distanceKm !== undefined) parts.push(formatDistance(b.distanceKm));
  else parts.push(b.district);
  if (b.closesAt) parts.push(`${hhmm(b.closesAt)}'e kadar`);
  return parts.join(' · ');
}

/** Tükenen / kapalı kart için bir sonraki adım metni. */
export function nextOpenLine(b: BusinessX): string {
  if (b.opensAt) return `Yarın ${hhmm(b.opensAt)}'de tekrar`;
  return isClosed(b) ? 'Şu an kapalı · açılınca tekrar bak' : 'Yarın tekrar bak';
}

export function dietLabel(t: DietTag): string {
  return { GLUTENSIZ: 'Glutensiz', VEJETARYEN: 'Vejetaryen', HELAL: 'Helal', SUTSUZ: 'Sütsüz' }[t] ?? t;
}
export const businessDietTags = (b: BusinessX): DietTag[] => [
  ...new Set(activeListings(b).flatMap((l) => l.dietTags ?? [])),
];

// ---- Yol tarifi ----

export function openDirections(b: Pick<BusinessX, 'lat' | 'lng' | 'name'>): Promise<unknown> {
  const dest = `${b.lat},${b.lng}`;
  const url =
    Platform.OS === 'ios'
      ? `http://maps.apple.com/?daddr=${dest}&q=${encodeURIComponent(b.name)}`
      : `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
  return Linking.openURL(url).catch(() => {});
}
