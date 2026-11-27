import type { BusinessSummary } from "@askida/shared";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(rest.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Beklenmeyen hata");
  return data as T;
}

export async function listBusinesses(query = ""): Promise<BusinessSummary[] | null> {
  try {
    const { items } = await api<{ items: BusinessSummary[] }>(`/businesses${query}`);
    return items;
  } catch {
    return null; // API kapalıysa sayfa yine açılsın
  }
}

/** Herkese açık uçlar için: API kapalıysa null döner, sayfa yine açılır. */
export async function tryApi<T>(path: string): Promise<T | null> {
  try {
    return await api<T>(path);
  } catch {
    return null;
  }
}
