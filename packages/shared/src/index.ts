import { z } from "zod";

/** Platformun kapsadığı iki kategori: yemek ve giyim. */
export const CATEGORIES = ["FOOD", "CLOTHING"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABELS: Record<Category, string> = {
  FOOD: "Yemek",
  CLOTHING: "Giyim",
};

export const DIET_TAGS = ["GLUTENSIZ", "VEJETARYEN", "HELAL", "SUTSUZ"] as const;
export type DietTag = (typeof DIET_TAGS)[number];
export const DIET_TAG_LABELS: Record<DietTag, string> = {
  GLUTENSIZ: "Glutensiz",
  VEJETARYEN: "Vejetaryen",
  HELAL: "Helal",
  SUTSUZ: "Sütsüz",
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

/** Tutarın işletmeye ve platforma düşen kısmı. Komisyon kuruşa yuvarlanır (commissionKurus ile aynı hesap). */
export function commissionBreakdown(amountKurus: number): {
  amountKurus: number;
  commissionKurus: number;
  toBusinessKurus: number;
} {
  const c = commissionKurus(amountKurus);
  return { amountKurus, commissionKurus: c, toBusinessKurus: amountKurus - c };
}

/**
 * Türkçe bulunma eki: Fatih → "Fatih'te", Beyoğlu → "Beyoğlu'da", Kadıköy → "Kadıköy'de", Beşiktaş → "Beşiktaş'ta".
 * Ünlü uyumu son ünlüye, ünsüz uyumu son harfe (f s t k ç ş h p → t) bakar. Basit tutuldu (kaynaştırma "n" yok).
 */
export function locativeTr(word: string): string {
  const letters = word.toLocaleLowerCase("tr-TR").replace(/[^a-zçğıöşüâîû]/g, "");
  const lastVowel = [...letters].reverse().find((c) => "aıoueiöüâîû".includes(c));
  const back = lastVowel !== undefined && "aıouâ".includes(lastVowel);
  const hard = "fstkçşhp".includes(letters.slice(-1));
  return `${word}'${hard ? "t" : "d"}${back ? "a" : "e"}`;
}

/** Komisyon oranı yüzde olarak, ör. 6 ya da 7,5 (COMMISSION_RATE'ten hesaplanır). */
export function commissionPercentLabel(): string {
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(COMMISSION_RATE * 100);
}

/** Bağış ekranlarında tutarın altında gösterilen şeffaflık cümlesi. */
export function commissionText(amountKurus: number): string {
  const b = commissionBreakdown(amountKurus);
  return `${formatTRY(b.amountKurus)} bağışın ${formatTRY(b.toBusinessKurus)} tutarı doğrudan işletmeye gider; ${formatTRY(b.commissionKurus)} (%${commissionPercentLabel()}) platformun işletim gideridir.`;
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

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

// ---- Giriş / kayıt sözleşmesi (API ↔ web ↔ mobil) ----
//
// POST /auth/register          registerSchema           → MfaChallengeResponse (201, token yok)
// POST /auth/login             loginSchema              → AuthResponse | MfaChallengeResponse (mfaRequired)
// POST /auth/verify            verifySchema             → AuthResponse | MfaChallengeResponse (kayıtta telefon doğrulanınca step "EMAIL" challenge, token yok) (400 hatalı · 410 süresi doldu · 429 çok deneme)
// POST /auth/resend            resendSchema             → MfaChallengeResponse (60 sn kuralı, aynı challengeId)
// GET  /me/security            (Bearer)                 → SecurityInfo
// POST /me/2fa                 setTwoFactorSchema       → SecurityInfo | MfaChallengeResponse (kapatırken)
// POST /me/email/verify-start  (Bearer, gövde yok)      → MfaChallengeResponse (mevcut doğrulanmamış e-posta; step "EMAIL")
// POST /me/email/change        emailChangeSchema        → MfaChallengeResponse (yeni adrese kod; doğrulanınca e-posta değişir; 409 başka hesapta)
// POST /auth/otp/request       otpRequestSchema         → OtpRequestResponse
// POST /auth/otp/verify        otpVerifySchema          → AuthResponse
// POST /auth/social            socialLoginSchema        → AuthResponse
// POST /auth/business/register businessRegisterSchema   → MfaChallengeResponse (201, rol BUSINESS_OWNER, token doğrulamadan sonra)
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

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
  phone: phoneField,
});
export type RegisterInput = z.input<typeof registerSchema>;

/** Doğrulama kodunun gönderildiği kanal. */
export type MfaChannel = "SMS" | "EMAIL";
/** Kod ekranının hangi adım için olduğu: kayıtta telefon, kayıtta/ayarlarda e-posta, giriş (ve 2FA kapatma). */
export type MfaStep = "PHONE" | "EMAIL" | "LOGIN";

/** Kayıt / giriş / 2FA kapatma / e-posta doğrulama sonrası kod beklenen durum (token yok). */
export type MfaChallengeResponse = {
  /** Giriş yanıtında true (kayıt yanıtında da gönderilir); `isMfaChallenge` ile ayırt edilir. */
  mfaRequired: true;
  challengeId: string;
  /** Kodun gönderildiği kanal. */
  channel: MfaChannel;
  /** Maskeli hedef: SMS'te "+90 5•• ••• •• 67", e-postada "m•••@ornek.com". */
  destinationMasked: string;
  /** Hangi adım: PHONE (kayıtta telefon), EMAIL (e-posta doğrulama), LOGIN (giriş / 2FA kapatma). */
  step: MfaStep;
  /** Yalnızca SMS'te dolu (geriye dönük uyumluluk); e-postada yok. */
  phoneMasked?: string;
  /** Kodun geçerlilik süresi (saniye). */
  expiresIn: number;
  /** Yalnızca geliştirmede (ilgili sağlayıcı mock, production dışı). */
  devCode?: string;
};

/** Giriş yanıtı AuthResponse mi MfaChallengeResponse mu? */
export function isMfaChallenge(resp: unknown): resp is MfaChallengeResponse {
  return typeof resp === "object" && resp !== null && (resp as { mfaRequired?: unknown }).mfaRequired === true
    && typeof (resp as { challengeId?: unknown }).challengeId === "string";
}

export const verifySchema = z.object({
  challengeId: z.string().uuid("Geçersiz doğrulama isteği"),
  code: z.string().regex(/^\d{6}$/, "6 haneli kodu girin"),
});
export type VerifyInput = z.infer<typeof verifySchema>;

/** `channel` verilirse kod o kanala gönderilir (yalnızca giriş / 2FA kapatma challenge'ında ve doğrulanmış kanala). */
export const resendSchema = z.object({
  challengeId: z.string().uuid("Geçersiz doğrulama isteği"),
  channel: z.enum(["SMS", "EMAIL"]).optional(),
});
export type ResendInput = z.infer<typeof resendSchema>;

/** `enabled` (aç/kapat) ve/veya `channel` (kodun geleceği kanal; e-posta doğrulanmış olmalı). En az biri gerekir. */
export const setTwoFactorSchema = z
  .object({ enabled: z.boolean().optional(), channel: z.enum(["SMS", "EMAIL"]).optional() })
  .refine((v) => v.enabled !== undefined || v.channel !== undefined, { message: "Geçersiz bilgi" });
export type SetTwoFactorInput = z.infer<typeof setTwoFactorSchema>;

/** GET /me/security */
export type SecurityInfo = {
  /** Maskeli ("+90 5•• ••• •• 67") ya da telefon yoksa null. */
  phone: string | null;
  phoneVerified: boolean;
  twoFactorEnabled: boolean;
  /** Maskeli ("m•••@ornek.com") ya da e-posta yoksa null. */
  email: string | null;
  emailVerified: boolean;
  /** İki adımlı girişte kodun geldiği kanal. */
  twoFactorChannel: MfaChannel;
};

/** POST /me/email/change: yeni adrese kod gider; doğrulanınca (POST /auth/verify) e-posta güncellenir. */
export const emailChangeSchema = z.object({ email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin") });
export type EmailChangeInput = z.infer<typeof emailChangeSchema>;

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
    phone: phoneField,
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

export type Role = "DONOR" | "BUSINESS_OWNER" | "CASHIER" | "ADMIN" | "BENEFICIARY" | "CORPORATE";
export type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  businessId: string | null;
  /** İşletme hesaplarında: onay bekliyor mu (yeni kayıtlar admin onayına kadar haritada görünmez). */
  businessActive?: boolean;
  /** Bağışta "hikâyem paylaşılabilir" kutusunun varsayılanı (Ayarlar > Gizlilik). */
  storyConsentDefault?: boolean;
  /** Telefon SMS koduyla doğrulandı mı. */
  phoneVerified: boolean;
  /** E-posta kodla (ya da Apple/Google ile) doğrulandı mı. */
  emailVerified?: boolean;
  /** Şifreyle girişte SMS ile ikinci adım açık mı. */
  twoFactorEnabled: boolean;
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
  /** Bağış 30 gün kullanılmazsa yakındaki yoğun bir işletmeye aktarılabilsin mi (bakiye havuzu). */
  poolConsent: z.boolean().default(true),
  /** Bağış ulaştığında anonim hikâye olarak herkese açık paylaşılabilsin mi (varsayılan kapalı). */
  storyConsent: z.boolean().default(false),
});
export type CreateDonationInput = z.infer<typeof createDonationSchema>;

export const redeemSchema = z.object({
  /** Uygulamalı ihtiyaç sahibi için opsiyonel; telefonsuz kişide boş kalır. */
  beneficiaryCode: z.string().trim().min(6).max(16).optional(),
  /** Doluysa bu ilandan, boşsa bağış bakiyesinden düşülür. */
  listingId: z.string().min(1).optional(),
  /** Uygulamadan ayrılmış 6 haneli kod; verilirse ayırma tüketilir (beneficiary/işletme/ilan ayırmadan gelir). */
  holdCode: z.string().regex(/^\d{6}$/, "6 haneli ayırma kodunu girin").optional(),
});

/** İndirim penceresi süresi seçenekleri (dakika). */
export const DISCOUNT_MINUTES_OPTIONS = [30, 60, 90, 120] as const;

/** İşletme paneli "Askıya ekle" formu. */
export const createListingSchema = z
  .object({
    title: z.string().trim().min(2).max(80),
    category: z.enum(CATEGORIES),
    quantity: z.number().int().min(1).max(200),
    /** ISO tarih; ör. bugün 20:00. Boşsa süresiz. */
    availableUntil: z.string().datetime({ offset: true }).optional(),
    /** Son saat indirimli birim fiyat (kuruş, en az 1 TL). Yalnızca availableUntil doluysa verilebilir. */
    discountPriceKurus: z.number().int().min(100).optional(),
    /** İndirim penceresi: availableUntil'den kaç dakika önce başlasın. */
    discountMinutes: z
      .union([z.literal(30), z.literal(60), z.literal(90), z.literal(120)])
      .default(60),
    dietTags: z.array(z.enum(DIET_TAGS)).max(4).default([]),
    /** Giyimde beden/yaş, ör. "5-8 yaş". */
    sizeInfo: z.string().trim().min(1).max(40).optional(),
    /** POST /panel/uploads yanıtındaki yol ("/uploads/<uuid>.jpg|png"). */
    photoUrl: z
      .string()
      .regex(/^\/uploads\/[0-9a-f-]{36}\.(jpg|png)$/, "Geçersiz fotoğraf adresi")
      .optional(),
  })
  .refine((v) => v.discountPriceKurus === undefined || v.availableUntil !== undefined, {
    message: "İndirimli fiyat için son saat belirtilmeli",
    path: ["discountPriceKurus"],
  });
export type CreateListingInput = z.infer<typeof createListingSchema>;

/** FREE: ücretsiz askıda (kasiyer ihtiyaç sahibine düşer). DISCOUNT: son saat indirimli satışta. */
export type ListingPhase = "FREE" | "DISCOUNT";

export type ListingSummary = {
  id: string;
  title: string;
  category: Category;
  quantity: number;
  availableUntil: string | null;
  discountPriceKurus: number | null;
  discountMinutes: number;
  phase: ListingPhase;
  /** Diyet etiketleri (DIET_TAGS). */
  dietTags: DietTag[];
  /** Giyimde beden/yaş bilgisi, ör. "5-8 yaş". */
  sizeInfo: string | null;
  /** İşletme ilanı iptal etti: kartta "İptal edildi" + alternatifler gösterilir. quantity sayılmaz. */
  cancelled: boolean;
  cancelReason: string | null;
  /** Fotoğraf yolu ("/uploads/<dosya>"); yoksa null. Mutlak adres için API tabanına eklenir. */
  photoUrl: string | null;
};

/** İlanın o anki aşaması: indirim penceresi = availableUntil - discountMinutes → availableUntil. */
export function listingPhase(
  l: { discountPriceKurus: number | null; discountMinutes: number; availableUntil: Date | string | null },
  now: Date = new Date(),
): ListingPhase {
  if (l.discountPriceKurus == null || !l.availableUntil) return "FREE";
  const until = new Date(l.availableUntil).getTime();
  return now.getTime() >= until - l.discountMinutes * 60_000 ? "DISCOUNT" : "FREE";
}

export const reserveSchema = z.object({
  quantity: z.number().int().min(1).max(5),
  idempotencyKey: z.string().uuid(),
});
export type ReserveInput = z.infer<typeof reserveSchema>;

export const pickupSchema = z.object({
  pickupCode: z.string().regex(/^\d{6}$/, "6 haneli teslim kodunu girin"),
});
export type PickupInput = z.infer<typeof pickupSchema>;

export type RedeemInput = z.infer<typeof redeemSchema>;

export const registerBeneficiarySchema = z.object({
  tc: z.string().refine(isValidTcKimlik, "Geçersiz T.C. kimlik numarası"),
});

/** İşletme sayfası ve kapı QR sayfasındaki herkese açık şeffaflık sayacı. */
export type BusinessStats = {
  /** Bugüne kadar bağışla bırakılan birim. */
  donatedUnits: number;
  /** Bunlardan ihtiyaç sahibine ulaşan. */
  usedUnits: number;
  /** Şu an askıdaki yemek adedi (bakiye + ilanlar). */
  nowFood: number;
  /** Şu an askıdaki giyim adedi (bakiye + ilanlar). */
  nowClothing: number;
  /** Şu an askıda: bağıştan gelen bakiye. */
  nowDonated: number;
  /** Şu an askıda: esnafın kendi eklediği (ilan) ürünler. */
  nowSurplus: number;
};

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
  stats: BusinessStats;
  distanceKm?: number;
  /** Şu an açık mı (İstanbul saati). Çalışma saati girilmemişse null. */
  openNow: boolean | null;
  kind: BusinessKind;
  /** Son 14 günde katıldı: "Yeni" rozeti. */
  isNew: boolean;
  status: BusinessStatus;
  /** Bugünkü kapanış (ISO); çalışma saati yoksa ya da bugün kapalıysa null. */
  closesAt: string | null;
  /** "Şu an askıda" - aktif ayırmalar düşülmüş. */
  availableNow: number;
  /** Bu işletmede bugüne kadar ihtiyaç sahibine ulaşan toplam birim (şeffaflık satırı). */
  everUsedUnits: number;
  /** Son 30 günde ayırmaların teslim oranı (0-100): "Ayırmaların %92'sini teslim etti". Ayırma yoksa null. */
  responseScore: number | null;
};

/** "42 askı bırakıldı · 37 ulaştı" */
export function statsLine(s: Pick<BusinessStats, "donatedUnits" | "usedUnits">): string {
  return `${s.donatedUnits} askı bırakıldı · ${s.usedUnits} ulaştı`;
}

/** "Şu an askıda: 5 bağıştan · 3 esnafın eklediği" (esnaf kısmı 0 ise gösterilmez). */
export function nowLine(donated: number, surplus: number): string {
  return `Şu an askıda: ${donated} bağıştan${surplus > 0 ? ` · ${surplus} esnafın eklediği` : ""}`;
}

export function businessNowLine(s: BusinessStats): string {
  return nowLine(s.nowDonated, s.nowSurplus);
}

// ---- Şeffaflık ve takip sözleşmesi ----

export type DonationState = "ASKIDA" | "KISMEN" | "ULASTI" | "AKTARILDI";
export const DONATION_STATE_LABELS: Record<DonationState, string> = {
  ASKIDA: "Askıda",
  KISMEN: "Kısmen kullanıldı",
  ULASTI: "Ulaştı",
  AKTARILDI: "Aktarıldı",
};

export function donationState(d: {
  units: number;
  usedUnits: number;
  remainingUnits: number;
  /** Havuzla başka işletmeye aktarıldı mı. */
  pooled: boolean;
}): DonationState {
  if (d.pooled) return "AKTARILDI";
  if (d.usedUnits <= 0) return "ASKIDA";
  if (d.remainingUnits <= 0 || d.usedUnits >= d.units) return "ULASTI";
  return "KISMEN";
}

/** Bağışın bir biriminin ihtiyaç sahibine ulaşması. İhtiyaç sahibi hakkında bilgi içermez. */
export type ImpactItem = { at: string; district: string; businessName: string; category: Category };
export type ImpactResponse = { items: ImpactItem[]; usedUnits: number; totalUnits: number };

export const NOTIFICATION_TYPES = ["DONATION_USED", "POOL_TRANSFER", "POOL_IN", "POOL_OUT", "BADGE", "GOAL", "DISCOUNT_NEARBY", "BUSINESS_REVIEW"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
};
export type NotificationsResponse = { items: NotificationItem[]; unread: number };
export const markNotificationsReadSchema = z.object({ ids: z.array(z.string().min(1)).max(200).optional() });

export type DonationListItem = {
  id: string;
  createdAt: string;
  paidAt: string | null;
  businessId: string;
  businessName: string;
  district: string;
  category: Category;
  units: number;
  amountKurus: number;
  commissionKurus: number;
  usedUnits: number;
  remainingUnits: number;
  state: DonationState;
  poolConsent: boolean;
  /** Havuzla aktarıldıysa hedef işletmenin adı. */
  pooledTo?: string;
};
export type DonationsResponse = { items: DonationListItem[]; totalUnits: number };

export type Receipt = {
  id: string;
  createdAt: string;
  paidAt: string | null;
  businessName: string;
  district: string;
  category: Category;
  units: number;
  amountKurus: number;
  commissionKurus: number;
  toBusinessKurus: number;
  usedUnits: number;
  remainingUnits: number;
  status: "PENDING" | "PAID" | "FAILED";
};

export type CertificatePublic = {
  code: string;
  displayName: string;
  totalUnits: number;
  usedUnits: number;
  districts: string[];
  issuedAt: string;
  /** Hesap silindiği için iptal edilmiş sertifika. */
  revoked?: boolean;
};

export type ReservationStatus = "PAID" | "PICKED_UP" | "CANCELLED";
export type ReservationItem = {
  id: string;
  listingId: string;
  listingTitle: string;
  businessName: string;
  district: string;
  quantity: number;
  amountKurus: number;
  commissionKurus: number;
  pickupCode: string;
  status: ReservationStatus;
  createdAt: string;
  pickedUpAt: string | null;
};
export type ReserveResponse = { reservation: ReservationItem; pickupCode: string };


/** Bağış bakiyesi + ilanlardaki toplam adet: "şu an askıda" sayısı (iptal edilen ilanlar sayılmaz). */
export function totalAvailable(b: Pick<BusinessSummary, "balanceUnits" | "listings">): number {
  return b.balanceUnits + b.listings.reduce((s, l) => s + (l.cancelled ? 0 : l.quantity), 0);
}

/** "GİYİM" gibi Türkçe büyük harf (İ/I) için; React Native textTransform bunu yanlış yapar. */
/** Sayıya iyelik eki ekler (okunuşa göre): 2 → "2'si", 3 → "3'ü", 40 → "40'ı". */
export function possessiveTr(n: number): string {
  const v = Math.abs(Math.trunc(n));
  const byDigit = ["ı", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"]; // sıfır..dokuz
  const byTens = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"]; // on..doksan
  let suffix: string;
  if (v === 0) suffix = byDigit[0];
  else if (v % 10 !== 0) suffix = byDigit[v % 10];
  else if (v % 100 !== 0) suffix = byTens[(v % 100) / 10];
  else if (v % 1000 !== 0) suffix = "ü"; // yüz
  else if (v % 1_000_000 !== 0) suffix = "i"; // bin
  else suffix = "u"; // milyon ve üstü
  return `${n}'${suffix}`;
}

export const upperTr = (s: string) => s.toLocaleUpperCase("tr-TR");

/** İlan son saati, ör. "son 20:00" (İstanbul saati). */
export function untilLabel(iso: string): string {
  const t = new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
  return `son ${t}`;
}


// ---- Web iyileştirmeleri: herkese açık istatistikler, çalışma saatleri, kurumsal başvuru ----

export type PublicStats = {
  donatedUnits: number;
  usedUnits: number;
  /** Şu an askıda bekleyen birim (bakiye + ilanlar). */
  nowUnits: number;
  /** Şu an askıda: aktif işletmelerin bağış bakiyesi toplamı. */
  nowDonatedUnits: number;
  /** Şu an askıda: esnafın eklediği (aktif, süresi dolmamış) ilan stoku. */
  nowSurplusUnits: number;
  totalAmountKurus: number;
  toBusinessKurus: number;
  commissionKurus: number;
  businessCount: number;
  donorCount: number;
  districts: { district: string; donatedUnits: number; usedUnits: number }[];
  updatedAt: string;
};

export type ImpactMapItem = {
  district: string;
  lat: number;
  lng: number;
  usedUnits: number;
  donatedUnits: number;
  businessCount: number;
};

/** Anonim hikâye. `at` yalnızca gün (YYYY-MM-DD, İstanbul); kesin saat asla dönmez. */
export type Story = { id: string; at: string; district: string; category: Category; text: string };

export type TopBusinessBadge = "Altın Askı" | "Gümüş Askı" | "Bronz Askı";
export type TopBusiness = {
  id: string;
  name: string;
  district: string;
  category: Category;
  qrSlug: string;
  usedUnits: number;
  badge: TopBusinessBadge | null;
};

/** Bu ayki ulaşan askı sayısından rozet. */
export function badgeForUnits(usedUnits: number): TopBusinessBadge | null {
  if (usedUnits >= 50) return "Altın Askı";
  if (usedUnits >= 20) return "Gümüş Askı";
  if (usedUnits >= 5) return "Bronz Askı";
  return null;
}

export type MonthlyReport = {
  /** YYYY-MM */
  month: string;
  donatedUnits: number;
  usedUnits: number;
  amountKurus: number;
  commissionKurus: number;
  districts: string[];
  businesses: { name: string; district: string; units: number }[];
};

// ---- Mobil P2/P3 (docs/ozellikler/mobil-p2-p3-spec.md) ----

/** GET /me/monthly-summary?month=YYYY-MM: MonthlyReport + mahalle haritası. */
export type MonthlySummary = MonthlyReport & {
  districtsMap: { district: string; lat: number; lng: number; units: number }[];
};

export const NOTIFICATION_PREF_KEYS = ["DONATION_USED", "POOL", "DISCOUNT_NEARBY", "BADGE", "GOAL"] as const;
export type NotificationPrefKey = (typeof NOTIFICATION_PREF_KEYS)[number];
/** GET/PUT /me/notification-prefs. Sessiz saat yalnızca push için; şimdilik kaydedilir. */
export type NotificationPrefs = {
  types: Record<NotificationPrefKey, boolean>;
  quietHours: { enabled: boolean; start: string; end: string };
  /** Açıksa DONATION_USED tek tek değil günde bir "Bugün N askın ulaştı" olarak birleşir. */
  dailyDigest: boolean;
};
const prefHhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Saat SS:DD biçiminde olmalı");
export const notificationPrefsSchema = z.object({
  types: z.object({
    DONATION_USED: z.boolean(),
    POOL: z.boolean(),
    DISCOUNT_NEARBY: z.boolean(),
    BADGE: z.boolean(),
    GOAL: z.boolean(),
  }),
  quietHours: z.object({ enabled: z.boolean(), start: prefHhmm, end: prefHhmm }),
  dailyDigest: z.boolean(),
});
export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  types: { DONATION_USED: true, POOL: true, DISCOUNT_NEARBY: true, BADGE: true, GOAL: true },
  quietHours: { enabled: false, start: "22:00", end: "08:00" },
  dailyDigest: false,
};

export const BADGE_KEYS = ["FIRST", "REACHED_10", "REACHED_50", "WINTER_COAT", "NEIGHBOR_FRIEND", "LOYAL_DONOR", "POOL_HERO"] as const;
export type BadgeKey = (typeof BADGE_KEYS)[number];
/** GET /me/badges */
export type Badge = {
  key: BadgeKey;
  title: string;
  description: string;
  earned: boolean;
  earnedAt?: string;
  progress: { current: number; target: number };
};

/** GET /public/goals: ilçe/ay hedefleri. current = o ilçede bu ay ulaşan birim. Sıralama tablosu yok. */
export type NeighborhoodGoal = {
  id: string;
  district: string;
  title: string;
  target: number;
  current: number;
  unit: string;
  endsAt: string;
};

/** GET /panel/day-summary (staff); tarih/sayımlar İstanbul gününe göre. */
export type DaySummary = {
  /** YYYY-MM-DD */
  date: string;
  redeemedCount: number;
  holdsUsed: number;
  holdsExpired: number;
  donationsIn: number;
  discountRevenueKurus: number;
  balanceNow: number;
  listingsActive: number;
  responseScore: number | null;
};

/** POST /panel/uploads (multipart "file") -> 201. */
export type UploadResponse = { url: string };

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export const DAY_LABELS_TR: Record<DayKey, string> = {
  mon: "Pazartesi", tue: "Salı", wed: "Çarşamba", thu: "Perşembe", fri: "Cuma", sat: "Cumartesi", sun: "Pazar",
};
/** [açılış, kapanış] "HH:MM". Kapanış açılıştan küçükse aralık gece yarısını geçer (18:00–02:00). */
export type OpeningRange = [string, string];
export type OpeningHours = Partial<Record<DayKey, OpeningRange[]>>;

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Saat SS:DD biçiminde olmalı");
const rangeSchema = z
  .tuple([hhmm, hhmm])
  .refine(([a, b]) => a !== b, "Açılış ve kapanış saati aynı olamaz");
const dayRanges = z.array(rangeSchema).max(3, "Günde en fazla 3 aralık girilebilir");
export const openingHoursSchema = z
  .object({
    mon: dayRanges.optional(),
    tue: dayRanges.optional(),
    wed: dayRanges.optional(),
    thu: dayRanges.optional(),
    fri: dayRanges.optional(),
    sat: dayRanges.optional(),
    sun: dayRanges.optional(),
  })
  .strict();

const WEEKDAY_TO_KEY: Record<string, DayKey> = { Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri", Sat: "sat", Sun: "sun" };
const istanbulParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Istanbul",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Verilen an (İstanbul saati) işletme açık mı? Gece yarısını geçen aralıkları destekler. */
export function isOpenAt(hours: OpeningHours, date: Date = new Date()): boolean {
  const parts = istanbulParts.formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const today = WEEKDAY_TO_KEY[get("weekday")];
  if (!today) return false;
  const m = Number(get("hour")) * 60 + Number(get("minute"));
  const yesterday = DAY_KEYS[(DAY_KEYS.indexOf(today) + 6) % 7]!;

  for (const [open, close] of hours[today] ?? []) {
    const o = toMin(open), c = toMin(close);
    if (o < c ? m >= o && m < c : m >= o) return true;
  }
  // Dünden taşan gece yarısı aralıkları.
  for (const [open, close] of hours[yesterday] ?? []) {
    const o = toMin(open), c = toMin(close);
    if (o > c && m < c) return true;
  }
  return false;
}

export const corporateInquirySchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  phone: z.string().trim().max(30).optional(),
  estimatedMonthlyUnits: z.number().int().min(1).max(100000).optional(),
  message: z.string().trim().min(10).max(2000),
});
export type CorporateInquiryInput = z.infer<typeof corporateInquirySchema>;

// ---- Mobil demo zenginleştirme (docs/ozellikler/mobil-demo-spec.md) ----

export const BUSINESS_KINDS = ["LOKANTA", "CORBACI", "FIRIN", "KAFE", "PIDECI", "BUFE", "GIYIM", "COCUK_GIYIM", "AYAKKABI"] as const;
export type BusinessKind = (typeof BUSINESS_KINDS)[number];
export const BUSINESS_KIND_LABELS: Record<BusinessKind, string> = {
  LOKANTA: "Lokanta",
  CORBACI: "Çorbacı",
  FIRIN: "Fırın",
  KAFE: "Kafe",
  PIDECI: "Pideci",
  BUFE: "Büfe",
  GIYIM: "Giyim",
  COCUK_GIYIM: "Çocuk giyim",
  AYAKKABI: "Ayakkabı",
};

/** FULL: 3+ · LOW: 1-2 · SOLD_OUT: 0 · CLOSED: saat dışında · DISCOUNT: son saat indirimli ilan var. */
export const BUSINESS_STATUSES = ["FULL", "LOW", "SOLD_OUT", "CLOSED", "DISCOUNT"] as const;
export type BusinessStatus = (typeof BUSINESS_STATUSES)[number];
export const BUSINESS_STATUS_LABELS: Record<BusinessStatus, string> = {
  FULL: "Ücretsiz",
  LOW: "Az kaldı",
  SOLD_OUT: "Tükendi",
  CLOSED: "Kapalı",
  DISCOUNT: "Son saat",
};

/** GET /businesses sorgu parametreleri (hepsi opsiyonel). */
export type BusinessListQuery = {
  lat?: number;
  lng?: number;
  category?: Category;
  kind?: BusinessKind;
  diet?: DietTag;
  status?: BusinessStatus;
};

/** Ayırma süresi (dakika): "Senin için 30 dk ayrıldı". */
export const HOLD_MINUTES = 30;
export const HOLD_STATUSES = ["ACTIVE", "USED", "EXPIRED", "CANCELLED"] as const;
export type HoldStatus = (typeof HOLD_STATUSES)[number];

export type Hold = {
  id: string;
  /** Kasada söylenecek 6 haneli kod. */
  code: string;
  businessId: string;
  businessName: string;
  district: string;
  listingId: string | null;
  listingTitle: string | null;
  createdAt: string;
  expiresAt: string;
  status: HoldStatus;
};

export const createHoldSchema = z.object({
  businessId: z.string().min(1),
  listingId: z.string().min(1).optional(),
});
export type CreateHoldInput = z.infer<typeof createHoldSchema>;
/** POST /holds -> 201 Hold. 409: stok yok { error, alternatives }. 429: günlük hak doldu. 409 ayrıca zaten aktif ayırma varsa. */
export type HoldConflictResponse = { error: string; alternatives: BusinessSummary[] };

/** GET /me/quota (BENEFICIARY). */
export type QuotaResponse = {
  dailyLimit: number;
  usedToday: number;
  remaining: number;
  activeHold: Hold | null;
};

/** GET /me/impact-summary (bağışçı): ana sayfa etki satırı. */
export type ImpactSummary = {
  /** Bu ay (İstanbul) bağışlarından ulaşan birim sayısı. */
  thisMonthUsed: number;
  /** En son ulaşma zamanı (ISO), hiç yoksa null. */
  lastUsedAt: string | null;
  lastDistrict: string | null;
  /** En son ulaşma gününde (aynı ilçe) ulaşan birim sayısı. */
  lastUsedUnits: number;
};

/** POST /panel/listings/:id/cancel */
export const cancelListingSchema = z.object({ reason: z.string().trim().max(200).optional() });
export type CancelListingInput = z.infer<typeof cancelListingSchema>;

/** Kasiyer: ayırma koduyla teslim (RedeemInput.holdCode). */
export const HOLD_CODE_REGEX = /^\d{6}$/;

// ---- Demo (yalnızca DEMO_MODE=true ve NODE_ENV!=="production"; aksi halde tüm /demo/* uçları 404) ----

export const DEMO_ROLE_KEYS = ["elif", "can", "ayse", "mert", "haci", "kurumsal", "admin"] as const;
export type DemoRoleKey = (typeof DEMO_ROLE_KEYS)[number];
export type DemoRoleInfo = {
  key: DemoRoleKey;
  name: string;
  /** Kısa açıklama, ör. "Bağışçı · 23 bağış". */
  description: string;
  /** Hesabın rolü; Ayşe teyze için null (kayıtsız, hesap yok). */
  role: Role | null;
};
/** GET /demo/roles */
export type DemoRolesResponse = { roles: DemoRoleInfo[] };
export const demoLoginSchema = z.object({ role: z.enum(DEMO_ROLE_KEYS) });
/**
 * POST /demo/login { role } -> token + user. İstisna: "ayse" için hesap yoktur: token ve user null,
 * beneficiaryCode (QR kart kodu) döner; mobil bu durumda oturumsuz "QR kartım" ekranını gösterir.
 */
export type DemoLoginResponse = {
  token: string | null;
  user: AuthUser | null;
  beneficiaryCode?: string;
};
/** GET /demo/clock, POST /demo/clock {offsetMinutes} (0 = sıfırla). */
export const demoClockSchema = z.object({ offsetMinutes: z.number().int().min(0).max(60 * 24 * 7) });
export type DemoClock = { offsetMinutes: number; now: string };

// ---- Ayarlar ve rol bazlı Hesabım (docs/ozellikler/ayarlar-hesabim-spec.md) ----

/** PATCH /me -> AuthUser. En az bir alan gerekir. */
export const updateMeSchema = z
  .object({
    name: z.string().trim().min(2, "Ad en az 2 karakter olmalı").max(80, "Ad en fazla 80 karakter olabilir").optional(),
    storyConsentDefault: z.boolean().optional(),
  })
  .strict()
  .refine((v) => v.name !== undefined || v.storyConsentDefault !== undefined, "Güncellenecek alan yok");
export type UpdateMeInput = z.infer<typeof updateMeSchema>;

/** POST /me/password -> 204. Yanlış mevcut şifre 400; şifresiz (OTP/sosyal) hesap 409. */
export const changePasswordSchema = z.object({
  current: z.string().min(1, "Mevcut şifre gerekli").max(128),
  next: z.string().min(8, "Yeni şifre en az 8 karakter olmalı").max(128),
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** GET /me/login-methods */
export type LoginMethods = { email: boolean; phone: boolean; apple: boolean; google: boolean; password: boolean };

/**
 * GET /me/export -> kullanıcının YALNIZCA kendi verisi (KVKK). Başka kullanıcı, ihtiyaç sahibi,
 * T.C. no ya da ödeme referansı içermez.
 */
export type UserExport = {
  exportedAt: string;
  profile: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    role: Role;
    createdAt: string;
    storyConsentDefault: boolean;
    notificationPrefs: NotificationPrefs;
  };
  donations: {
    id: string;
    createdAt: string;
    paidAt: string | null;
    businessName: string;
    district: string;
    units: number;
    amountKurus: number;
    commissionKurus: number;
    status: "PENDING" | "PAID" | "FAILED";
    usedUnits: number;
    remainingUnits: number;
    poolConsent: boolean;
    storyConsent: boolean;
  }[];
  reservations: {
    id: string;
    createdAt: string;
    businessName: string;
    listingTitle: string;
    quantity: number;
    amountKurus: number;
    status: ReservationStatus;
    pickedUpAt: string | null;
  }[];
  notifications: { id: string; type: NotificationType; title: string; body: string; readAt: string | null; createdAt: string }[];
  badges: { key: string; earnedAt: string }[];
  certificates: { code: string; displayName: string; totalUnits: number; usedUnits: number; districts: string[]; issuedAt: string; revoked: boolean }[];
};

/** PATCH /panel/business (yalnızca BUSINESS_OWNER). Vergi no değiştirilemez; en az bir alan gerekir. */
export const businessUpdateSchema = z
  .object({
    openingHours: openingHoursSchema.optional(),
    name: z.string().trim().min(2, "İşletme adı en az 2 karakter olmalı").max(100).optional(),
    address: z.string().trim().min(5, "Adres en az 5 karakter olmalı").max(200).optional(),
    district: z.string().trim().min(2).max(60).optional(),
    /** Bir askıda biriminin bedeli, kuruş. 10 TL – 2.000 TL. */
    unitPriceKurus: z.number().int().min(1000, "Birim bedeli en az 10 TL olmalı").max(200000, "Birim bedeli en fazla 2.000 TL olabilir").optional(),
    /** Haritadaki konum; kayıttakiyle aynı sınırlar. İkisi birlikte gönderilir. */
    lat: z.number().min(35).max(43).optional(),
    lng: z.number().min(25).max(45).optional(),
  })
  .strict()
  .refine((v) => (v.lat === undefined) === (v.lng === undefined), "Enlem ve boylam birlikte gönderilmeli")
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Güncellenecek alan yok");
export type BusinessUpdateInput = z.infer<typeof businessUpdateSchema>;

/** GET /panel/staff -> { items }. Yalnızca işletme sahibi, kendi işletmesi. */
export type StaffMember = {
  id: string;
  name: string;
  email: string | null;
  role: "BUSINESS_OWNER" | "CASHIER";
  createdAt: string;
};
export type StaffListResponse = { items: StaffMember[] };
/** POST /panel/staff -> StaffMember (201). Mevcut e-posta 409. DELETE /panel/staff/:userId -> 204 (kendini kaldıramaz: 403). */
export const staffCreateSchema = z.object({
  name: z.string().trim().min(2, "Ad en az 2 karakter olmalı").max(80),
  email: z.string().trim().toLowerCase().email("Geçersiz e-posta"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı").max(128),
});
export type StaffCreateInput = z.infer<typeof staffCreateSchema>;

/** GET /admin/stats (yalnızca ADMIN). */
export type AdminStats = {
  businesses: { active: number; pending: number };
  donors: number;
  todayUsed: number;
  monthDonatedKurus: number;
  pendingCorporate: number;
};

/** pending = onay bekliyor; active = yayında; inactive = reddedilmiş ya da pasife alınmış. */
export const ADMIN_BUSINESS_STATUSES = ["pending", "active", "inactive"] as const;
export type AdminBusinessStatus = (typeof ADMIN_BUSINESS_STATUSES)[number];
export type AdminBusinessItem = {
  id: string;
  name: string;
  district: string;
  address: string;
  category: Category;
  kind: BusinessKind;
  taxNumber: string;
  unitPriceKurus: number;
  balanceUnits: number;
  status: AdminBusinessStatus;
  /** Red sebebi (reddedilmişse). */
  rejectedReason: string | null;
  createdAt: string;
  owner: { id: string; name: string; email: string | null; phone: string | null } | null;
};
/** GET /admin/businesses?status=... -> { items } */
export type AdminBusinessesResponse = { items: AdminBusinessItem[] };
/** POST /admin/businesses/:id/reject */
export const adminRejectSchema = z.object({ reason: z.string({ required_error: "Red sebebi gerekli" }).trim().min(3, "Red sebebi en az 3 karakter olmalı").max(300) });
export type AdminRejectInput = z.infer<typeof adminRejectSchema>;

/** GET /admin/corporate-inquiries -> { items } (IP özeti yok). */
export type AdminCorporateInquiry = {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string | null;
  estimatedMonthlyUnits: number | null;
  message: string;
  createdAt: string;
};
export type AdminCorporateInquiriesResponse = { items: AdminCorporateInquiry[] };
