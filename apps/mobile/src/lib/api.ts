import type { BusinessSummary, Category } from '@askida/shared';

/**
 * Telefonda test ederken "localhost" telefonun kendisidir; bilgisayarın yerel IP'sini verin:
 *   apps/mobile/.env  →  EXPO_PUBLIC_API_URL=http://192.168.1.x:4000
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';

/** Web sitesi adresi (sertifika gibi sayfalar için). Verilmezse API adresinde 4000 → 3000. */
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? API_URL.replace(':4000', ':3000');

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** `token` verilirse `Authorization: Bearer` başlığı eklenir. Hata durumunda API'nin `{error}` metniyle ApiError fırlatır. */
export async function api<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? 'Beklenmeyen hata', res.status);
  return data as T;
}

export type NearbyQuery = { category?: Category; lat?: number; lng?: number };

export function listBusinesses(q: NearbyQuery = {}) {
  const p = new URLSearchParams();
  if (q.category) p.set('category', q.category);
  if (q.lat !== undefined && q.lng !== undefined) {
    p.set('lat', String(q.lat));
    p.set('lng', String(q.lng));
  }
  const qs = p.toString();
  return api<{ items: BusinessSummary[] }>(`/businesses${qs ? `?${qs}` : ''}`).then((r) => r.items);
}
export const getBusiness = (id: string) => api<BusinessSummary>(`/businesses/${encodeURIComponent(id)}`);

/** RN'de crypto.randomUUID her ortamda yok; idempotency anahtarı için yeterli v4 UUID. */
export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const getBusinessBySlug = (slug: string) => api<BusinessSummary>(`/q/${encodeURIComponent(slug)}`);
