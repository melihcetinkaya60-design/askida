/** Ayarlar / rol bazlı Hesabım ekranlarının API tipleri artık @askida/shared'den gelir; burada kısa yeniden dışa aktarımlar. */
export type {
  AdminBusinessItem as AdminBusiness,
  AdminCorporateInquiry as CorporateInquiryItem,
  AdminStats,
  LoginMethods,
  StaffMember,
} from '@askida/shared';

/** Dizi ya da { items } döndüren uçları aynı biçime getirir. */
export function toList<T>(r: unknown): T[] {
  if (Array.isArray(r)) return r as T[];
  const items = (r as { items?: unknown } | null)?.items;
  return Array.isArray(items) ? (items as T[]) : [];
}
