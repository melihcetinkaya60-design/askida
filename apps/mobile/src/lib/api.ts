import Constants from 'expo-constants';
import type { Category, DemoClock, DemoLoginResponse, DemoRoleKey, DemoRolesResponse } from '@askida/shared';

import type {
  BusinessKind,
  BusinessStatus,
  BusinessX,
  DietTag,
  Hold,
  ImpactSummary,
  Quota,
} from '@/lib/types-demo';

/**
 * API adresi. Seçenekler (apps/mobile/.env → EXPO_PUBLIC_API_URL):
 *   - http://192.168.1.x:4000  →  aynı Wi-Fi ağında doğrudan bağlantı
 *   - auto (ya da boş)          →  uygulamanın yüklendiği Metro adresinden türetilir: `<metro>/api` (tünel sunucusu *.exp.direct / *.on.expo.app ise https).
 *     Metro, `/api/*` isteklerini yerel API'ye aktarır; `expo start --tunnel` ile her ağda çalışır.
 */
function resolveApiUrl(): string {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env && env !== 'auto') return env;
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const scheme = /\.(exp\.direct|on\.expo\.app)$/.test(hostUri.split(':')[0]) ? 'https' : 'http';
    return `${scheme}://${hostUri}/api`;
  }
  return 'http://localhost:4000';
}

export const API_URL = resolveApiUrl();

/** Web sitesi adresi (sertifika gibi sayfalar için). Verilmezse API/Metro adresinde 4000|8081 → 3000 (tünelde web yoktur). */
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? API_URL.replace(/\/api$/, '').replace(/:(4000|8081)$/, ':3000');

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly data?: unknown) {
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
  if (!res.ok) throw new ApiError(data.error ?? 'Beklenmeyen hata', res.status, data);
  return data as T;
}

export type NearbyQuery = {
  category?: Category;
  kind?: BusinessKind;
  diet?: DietTag;
  status?: BusinessStatus;
  lat?: number;
  lng?: number;
};

/** fetch ağ hatasıyla (sunucuya hiç ulaşılamadı) mı koptu? ApiError değilse ve TypeError ise internet yok demektir. */
export function isNetworkError(e: unknown): boolean {
  if (e instanceof ApiError) return false;
  return e instanceof TypeError || (e instanceof Error && /network|failed to fetch|timed out/i.test(e.message));
}

/** Ekranda gösterilecek hata metni; internet yoksa sabit, anlaşılır bir cümle. */
export function errorMessage(e: unknown, fallback = 'Beklenmeyen hata'): string {
  if (isNetworkError(e)) return 'İnternet bağlantısı yok';
  return e instanceof Error ? e.message : fallback;
}

export function listBusinesses(q: NearbyQuery = {}) {
  const p = new URLSearchParams();
  if (q.category) p.set('category', q.category);
  if (q.kind) p.set('kind', q.kind);
  if (q.diet) p.set('diet', q.diet);
  if (q.status) p.set('status', q.status);
  if (q.lat !== undefined && q.lng !== undefined) {
    p.set('lat', String(q.lat));
    p.set('lng', String(q.lng));
  }
  const qs = p.toString();
  return api<{ items: BusinessX[] }>(`/businesses${qs ? `?${qs}` : ''}`).then((r) => r.items);
}
export const getBusiness = (id: string) => api<BusinessX>(`/businesses/${encodeURIComponent(id)}`);

/** Dizi ya da { items } döndüren uçları aynı biçime getirir. */
const asList = <T,>(r: unknown, key = 'items'): T[] =>
  Array.isArray(r) ? (r as T[]) : Array.isArray((r as Record<string, unknown>)?.[key]) ? ((r as Record<string, T[]>)[key] as T[]) : [];

export const getAlternatives = (id: string) =>
  api<unknown>(`/businesses/${encodeURIComponent(id)}/alternatives`).then((r) => asList<BusinessX>(r));

export const getQuota = (token: string) => api<Quota>('/me/quota', {}, token);
export const getImpactSummary = (token: string) => api<ImpactSummary>('/me/impact-summary', {}, token);
export const createHold = (token: string, businessId: string, listingId?: string) =>
  api<Hold>('/holds', { method: 'POST', body: JSON.stringify({ businessId, ...(listingId ? { listingId } : {}) }) }, token);
export const cancelHold = (token: string, id: string) =>
  api<unknown>(`/holds/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);

// ---- Demo (yalnızca DEMO_MODE açık sunucuda 200; aksi hâlde 404) ----

export const getDemoRoles = () => api<DemoRolesResponse>('/demo/roles').then((r) => r.roles);
export const demoLogin = (role: DemoRoleKey) =>
  api<DemoLoginResponse>('/demo/login', { method: 'POST', body: JSON.stringify({ role }) });
export const getDemoClock = () => api<DemoClock>('/demo/clock');
/** offsetMinutes mutlak değerdir (0 = sıfırla). */
export const setDemoClock = (offsetMinutes: number) =>
  api<DemoClock>('/demo/clock', { method: 'POST', body: JSON.stringify({ offsetMinutes }) });

/** RN'de crypto.randomUUID her ortamda yok; idempotency anahtarı için yeterli v4 UUID. */
export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const getBusinessBySlug = (slug: string) => api<BusinessX>(`/q/${encodeURIComponent(slug)}`);
