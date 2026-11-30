import type { ZodType } from "zod";
import type { AuthUser } from "@askida/shared";

/** Zod'un varsayılan (İngilizce) mesajlarını yakalar; şemalardaki Türkçe mesajlar olduğu gibi kalır. */
const ENGLISH_DEFAULT = /^(Invalid|Too small|Too big|String must|Required|Expected|Number must|Input)/i;

const FIELD_LABELS: Record<string, string> = {
  name: "Ad soyad",
  email: "E-posta",
  password: "Şifre",
  phone: "Telefon",
  code: "Kod",
  taxNumber: "Vergi / T.C. no",
  address: "Adres",
  district: "İlçe",
  unitPriceKurus: "Birim bedeli",
  idToken: "E-posta",
};

type Issue = { message: string; path: PropertyKey[]; code: string };

function turkishIssue(issue: Issue): string {
  if (!ENGLISH_DEFAULT.test(issue.message)) return issue.message;
  const key = String(issue.path[issue.path.length - 1] ?? "");
  if (key === "email" || issue.message.toLowerCase().includes("email")) return "Geçerli bir e-posta adresi girin";
  const label = FIELD_LABELS[key] ?? "Bu alan";
  if (issue.code === "too_small") return key === "password" ? "Şifre en az 8 karakter olmalı" : `${label} çok kısa veya boş`;
  if (issue.code === "too_big") return `${label} çok uzun`;
  return `${label} geçersiz`;
}

/** Şemayı çalıştırır; hata varsa ilk sorunun Türkçe mesajını döndürür. */
export function validate<T>(schema: ZodType<T>, data: unknown): { ok: true; data: T } | { ok: false; error: string } {
  const r = schema.safeParse(data);
  if (r.success) return { ok: true, data: r.data };
  return { ok: false, error: turkishIssue(r.error.issues[0] as Issue) };
}

/** ?next= yalnızca site içi göreli yol ise kabul edilir (open redirect engeli). */
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}

export function homeFor(user: AuthUser): string {
  return user.role === "BUSINESS_OWNER" || user.role === "CASHIER" ? "/panel" : "/";
}

export const ROLE_LABELS: Record<AuthUser["role"], string> = {
  DONOR: "Bağışçı",
  BUSINESS_OWNER: "İşletme sahibi",
  CASHIER: "Kasiyer",
  ADMIN: "Yönetici",
  BENEFICIARY: "İhtiyaç sahibi",
  CORPORATE: "Kurumsal",
};

export const inputCls = "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30";
export const primaryBtn = "w-full rounded-full bg-brand py-3 font-semibold text-white hover:bg-brand-dark disabled:opacity-60";
export const cardCls = "rounded-3xl bg-white p-6 ring-1 ring-ink/10";
