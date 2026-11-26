import { z } from "zod";

/** Platformun kapsadığı iki kategori: yemek ve giyim. */
export const CATEGORIES = ["FOOD", "CLOTHING"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABELS: Record<Category, string> = {
  FOOD: "Yemek",
  CLOTHING: "Giyim",
};

/** Uygulamalı ihtiyaç sahibi için tüm işletmelerde toplam günlük kullanım sınırı (iş planı 1.3). */
export const BENEFICIARY_DAILY_LIMIT = 1;

/** Her bağıştan alınan platform komisyonu (iş planı, bölüm 4.1). */
export const COMMISSION_RATE = 0.06;

/** Para her yerde kuruş cinsinden tam sayı olarak tutulur (float hatası olmasın). */
export function commissionKurus(amountKurus: number): number {
  return Math.round(amountKurus * COMMISSION_RATE);
}

export function formatTRY(kurus: number): string {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(kurus / 100);
}

/**
 * T.C. kimlik numarası algoritmik doğrulaması (11 hane, kontrol haneleri).
 * Gerçek kişi doğrulaması değildir; e-Devlet/NVİ entegrasyonu ayrıca gerekir.
 */
export function isValidTcKimlik(tc: string): boolean {
  if (!/^[1-9][0-9]{10}$/.test(tc)) return false;
  const d = tc.split("").map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  const d10 = (((odd * 7 - even) % 10) + 10) % 10;
  const d11 = d.slice(0, 10).reduce((a, b) => a + b, 0) % 10;
  return d[9] === d10 && d[10] === d11;
}

// ---- API sözleşmeleri (web, mobil ve backend aynı şemayı kullanır) ----

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

// ---- Giriş / kayıt sözleşmesi (API ↔ web ↔ mobil) ----
//
// POST /auth/register          registerSchema           → AuthResponse (201)
// POST /auth/login             loginSchema              → AuthResponse
// POST /auth/otp/request       otpRequestSchema         → OtpRequestResponse
// POST /auth/otp/verify        otpVerifySchema          → AuthResponse
// POST /auth/social            socialLoginSchema        → AuthResponse
// POST /auth/business/register businessRegisterSchema   → AuthResponse (201, rol BUSINESS_OWNER)
// GET  /auth/me                (Bearer)                 → AuthUser
// Hata gövdesi her zaman { error: string } (Türkçe, kullanıcıya gösterilebilir).

/** "0532 123 45 67", "+90 532 123 4567", "5321234567" → "+905321234567". Geçersizse null. */
export function normalizeTrPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local = digits.startsWith("90") && digits.length === 12 ? digits.slice(2)
    : digits.startsWith("0") && digits.length === 11 ? digits.slice(1)
    : digits;
  return /^5\d{9}$/.test(local) ? `+90${local}` : null;
}

const phoneField = z.string().transform((v, ctx) => {
  const p = normalizeTrPhone(v);
  if (!p) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Geçerli bir cep telefonu girin (5XX XXX XX XX)" });
    return z.NEVER;
  }
  return p;
});

export const otpRequestSchema = z.object({ phone: phoneField });
export type OtpRequestResponse = {
  /** Kodun geçerlilik süresi (saniye). */
  expiresIn: number;
  /** Yalnızca geliştirme modunda (SMS_PROVIDER=mock) döner; gerçek SMS'te asla. */
  devCode?: string;
};

export const otpVerifySchema = z.object({
  phone: phoneField,
  code: z.string().regex(/^\d{6}$/, "6 haneli kodu girin"),
  /** İlk girişte hesap oluşturulurken kullanılır; mevcut kullanıcıda yok sayılır. */
  name: z.string().trim().min(2).max(80).optional(),
});

export const SOCIAL_PROVIDERS = ["apple", "google"] as const;
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];
export const socialLoginSchema = z.object({
  provider: z.enum(SOCIAL_PROVIDERS),
  /** Apple/Google'ın verdiği kimlik jetonu. Geliştirme modunda "mock:<e-posta>" biçimi kabul edilir. */
  idToken: z.string().min(10).max(4096),
  /** Apple adı yalnızca ilk girişte verir. */
  name: z.string().trim().min(2).max(80).optional(),
});

/** Vergi kimlik no (10 hane) ya da şahıs şirketi için T.C. no (11 hane). */
export function isValidTaxNumber(v: string): boolean {
  if (/^\d{11}$/.test(v)) return isValidTcKimlik(v);
  if (!/^\d{10}$/.test(v)) return false;
  const d = v.split("").map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const t = (d[i] + 10 - (i + 1)) % 10;
    let p = (t * 2 ** (9 - i)) % 9;
    if (t !== 0 && p === 0) p = 9;
    sum += p;
  }
  return (10 - (sum % 10)) % 10 === d[9];
}

export const businessRegisterSchema = z.object({
  owner: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(128),
    phone: phoneField.optional(),
  }),
  business: z.object({
    name: z.string().trim().min(2).max(100),
    taxNumber: z.string().trim().refine(isValidTaxNumber, "Geçersiz vergi / T.C. kimlik numarası"),
    category: z.enum(CATEGORIES),
    district: z.string().trim().min(2).max(60),
    address: z.string().trim().min(5).max(200),
    lat: z.number().min(35).max(43),
    lng: z.number().min(25).max(45),
    /** Bir askıda biriminin bedeli, kuruş. 10 TL – 2.000 TL. */
    unitPriceKurus: z.number().int().min(1000).max(200000),
  }),
});
export type BusinessRegisterInput = z.input<typeof businessRegisterSchema>;

export type Role = "DONOR" | "BUSINESS_OWNER" | "CASHIER" | "ADMIN";
export type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  businessId: string | null;
  /** İşletme hesaplarında: onay bekliyor mu (yeni kayıtlar admin onayına kadar haritada görünmez). */
  businessActive?: boolean;
};
export type AuthResponse = { token: string; user: AuthUser };

/** Pilot ilçeler; işletme kaydında konum alınamazsa ilçe merkezi kullanılır. */
export const PILOT_DISTRICTS: Record<string, { lat: number; lng: number }> = {
  Beyoğlu: { lat: 41.0369, lng: 28.9850 },
  Fatih: { lat: 41.0186, lng: 28.9497 },
};

export const createDonationSchema = z.object({
  businessId: z.string().min(1),
  units: z.number().int().min(1).max(20),
  /** İstemci tarafında üretilen UUID; aynı istek tekrarlanırsa çift bağış oluşmaz. */
  idempotencyKey: z.string().uuid(),
});
export type CreateDonationInput = z.infer<typeof createDonationSchema>;

export const redeemSchema = z.object({
  /** Uygulamalı ihtiyaç sahibi için opsiyonel; telefonsuz kişide boş kalır. */
  beneficiaryCode: z.string().trim().min(6).max(16).optional(),
  /** Doluysa bu ilandan, boşsa bağış bakiyesinden düşülür. */
  listingId: z.string().min(1).optional(),
});

/** İşletme paneli "Askıya ekle" formu. */
export const createListingSchema = z.object({
  title: z.string().trim().min(2).max(80),
  category: z.enum(CATEGORIES),
  quantity: z.number().int().min(1).max(200),
  /** ISO tarih; ör. bugün 20:00. Boşsa süresiz. */
  availableUntil: z.string().datetime({ offset: true }).optional(),
});
export type CreateListingInput = z.infer<typeof createListingSchema>;

export type ListingSummary = {
  id: string;
  title: string;
  category: Category;
  quantity: number;
  availableUntil: string | null;
};
export type RedeemInput = z.infer<typeof redeemSchema>;

export const registerBeneficiarySchema = z.object({
  tc: z.string().refine(isValidTcKimlik, "Geçersiz T.C. kimlik numarası"),
});

export type BusinessSummary = {
  id: string;
  name: string;
  category: Category;
  district: string;
  address: string;
  lat: number;
  lng: number;
  unitPriceKurus: number;
  balanceUnits: number;
  qrSlug: string;
  /** İşletmenin askıya eklediği, süresi dolmamış ve tükenmemiş ürünler. */
  listings: ListingSummary[];
  distanceKm?: number;
};

/** Bağış bakiyesi + ilanlardaki toplam adet: "şu an askıda" sayısı. */
export function totalAvailable(b: Pick<BusinessSummary, "balanceUnits" | "listings">): number {
  return b.balanceUnits + b.listings.reduce((s, l) => s + l.quantity, 0);
}

/** "GİYİM" gibi Türkçe büyük harf (İ/I) için; React Native textTransform bunu yanlış yapar. */
export const upperTr = (s: string) => s.toLocaleUpperCase("tr-TR");

/** İlan son saati, ör. "son 20:00" (İstanbul saati). */
export function untilLabel(iso: string): string {
  const t = new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
  return `son ${t}`;
}
