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
});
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
  distanceKm?: number;
};
