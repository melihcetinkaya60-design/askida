/**
 * Mobil demo tohum verisi (docs/ozellikler/mobil-demo-spec.md bölüm 3).
 * YALNIZCA geliştirme: veritabanındaki TÜM verileri siler ve 12 kurgusal işletme, 6 demo rol ve
 * 60 günlük geçmişi yeniden kurar. NODE_ENV=production iken çalışmayı reddeder.
 *
 * Deterministiktir: sabit tohumlu sözde-rastgele üreteç + sabit kimlikler (demo_*); yalnızca zamanlar
 * "şimdi"ye göre kaydığı için her koşuda aynı hikâye yeniden kurulur. Tekrar çalıştırmak güvenlidir.
 *
 * Değişmezler: her bakiye birimi ödenmiş bir bağışla desteklenir (Business.balanceUnits = Σ remainingUnits),
 * bakiye kullanımları FIFO ile en eski bağışa bağlanır, havuzla aktarılan kaynak bağışların kalanı 0'dır.
 */
import type { Prisma } from "@prisma/client";
import { commissionKurus, locativeTr, type BusinessKind, type Category, type DietTag } from "@askida/shared";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { hashPassword } from "../lib/password.js";
import { hashTc } from "../lib/tc.js";
import { startOfMonthIstanbul, startOfTodayIstanbul } from "../lib/geo.js";
import { dayPartLabel } from "../lib/story.js";
import { convertToUnits, remainingValueKurus } from "./pool.js";
import { AYSE_CODE, demoEmail } from "../lib/demo-accounts.js";
import { syncBadges } from "../lib/badges.js";
import { istanbulDay } from "../lib/story.js";

if (env.NODE_ENV === "production") {
  console.error("seed:demo production ortamında çalışmaz (tüm veriyi siler).");
  process.exit(1);
}

// ---- Deterministik rastgelelik ----
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261130);
const rint = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;

// ---- Zaman (İstanbul sabit UTC+3) ----
const NOW = Date.now();
const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;
const todayStart = startOfTodayIstanbul(new Date(NOW)).getTime();
const monthStart = startOfMonthIstanbul(new Date(NOW)).getTime();
const istHour = (ts: number) => Math.floor((((ts + 3 * HOUR) % DAY) + DAY) % DAY / HOUR);
const istDay = (ts: number) => Math.floor((ts + 3 * HOUR) / DAY);
const clampPast = (ts: number, marginMin = 10) => Math.min(ts, NOW - marginMin * MIN);

/** Öğle ve akşam yoğun saat dağılımı; gün farkı verilen günün içinde bir an. */
function serviceMoment(daysAgo: number): number {
  const r = rnd();
  const hour = r < 0.42 ? rint(11, 13) : r < 0.77 ? rint(18, 20) : rint(8, 22);
  return todayStart - daysAgo * DAY + hour * HOUR + rint(0, 59) * MIN + rint(0, 59) * 1000;
}

/** Hizmet saatleri (11-14, 18-21) dışındaki bir anı sonraki pencereye kaydırır. */
function snapToService(ts: number): number {
  const h = istHour(ts);
  if ((h >= 11 && h < 14) || (h >= 18 && h < 21)) return ts;
  const dayStart = todayStart + (istDay(ts) - istDay(todayStart)) * DAY;
  if (h < 11) return dayStart + 11 * HOUR + rint(0, 150) * MIN;
  if (h < 18) return dayStart + 18 * HOUR + rint(0, 150) * MIN;
  return dayStart + DAY + 11 * HOUR + rint(0, 150) * MIN;
}

const hh = (h: number) => `${String(((h % 24) + 24) % 24).padStart(2, "0")}:00`;
const everyDay = (open: string, close: string) =>
  Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, [[open, close]]]));

// ---- İşletmeler ----
type ListingSpec = {
  title: string;
  category: Category;
  quantity: number;
  /** Şimdiden dakika sonra bitiş; null = süresiz. */
  untilMin?: number | null;
  discountPriceKurus?: number;
  discountMinutes?: number;
  dietTags?: DietTag[];
  sizeInfo?: string;
  /** İptal edilmiş ilan: şimdiden kaç dakika önce, neden. */
  cancelledMinAgo?: number;
  cancelReason?: string;
};
type BizSpec = {
  slug: string;
  name: string;
  kind: BusinessKind;
  category: Category;
  district: "Beyoğlu" | "Fatih";
  address: string;
  lat: number;
  lng: number;
  unitPriceKurus: number;
  /** Bağış bakiyesi (Σ remainingUnits) hedefi. */
  balance: number;
  closedNow?: boolean;
  joinedDaysAgo: number;
  listings: ListingSpec[];
  /** Son N tüketilen birim bugüne zorlanır. */
  forceTodayLast?: number;
};

const BIZ: BizSpec[] = [
  { slug: "demo-lokanta", name: "Hacı Lokantası", kind: "LOKANTA", category: "FOOD", district: "Beyoğlu", address: "Kuledibi Sk. No:14, Beyoğlu", lat: 41.0336, lng: 28.977, unitPriceKurus: 10000, balance: 9, joinedDaysAgo: 120, forceTodayLast: 1,
    listings: [
      { title: "Mercimek çorbası + pilav", category: "FOOD", quantity: 6, untilMin: 180, dietTags: ["HELAL", "VEJETARYEN", "SUTSUZ"] },
      { title: "Kuru fasulye + pilav", category: "FOOD", quantity: 4, untilMin: null, dietTags: ["HELAL"] },
    ] },
  { slug: "demo-corbaci", name: "Galata Çorbacısı", kind: "CORBACI", category: "FOOD", district: "Beyoğlu", address: "Galata Kulesi Sk. No:5, Beyoğlu", lat: 41.0256, lng: 28.9744, unitPriceKurus: 8000, balance: 2, joinedDaysAgo: 150, listings: [] },
  { slug: "demo-kafe", name: "Cihangir Kafe", kind: "KAFE", category: "FOOD", district: "Beyoğlu", address: "Akarsu Cd. No:22, Beyoğlu", lat: 41.0319, lng: 28.9826, unitPriceKurus: 7500, balance: 3, joinedDaysAgo: 100,
    listings: [{ title: "Günün tatlısı + filtre kahve", category: "FOOD", quantity: 4, untilMin: 40, discountPriceKurus: 3500, discountMinutes: 60, dietTags: ["VEJETARYEN"] }] },
  { slug: "demo-giyim", name: "Pera Giyim", kind: "GIYIM", category: "CLOTHING", district: "Beyoğlu", address: "İstiklal Cd. No:145, Beyoğlu", lat: 41.0369, lng: 28.985, unitPriceKurus: 20000, balance: 4, joinedDaysAgo: 200,
    listings: [
      { title: "Kışlık mont", category: "CLOTHING", quantity: 3, sizeInfo: "M beden" },
      { title: "Kazak", category: "CLOTHING", quantity: 2, sizeInfo: "L beden" },
    ] },
  { slug: "demo-bufe", name: "Tünel Büfe", kind: "BUFE", category: "FOOD", district: "Beyoğlu", address: "Tünel Meydanı No:3, Beyoğlu", lat: 41.0287, lng: 28.9733, unitPriceKurus: 6000, balance: 0, joinedDaysAgo: 90,
    listings: [{ title: "Tost + ayran", category: "FOOD", quantity: 2, cancelledMinAgo: 40, cancelReason: "Malzeme bitti", dietTags: ["HELAL"] }] },
  { slug: "demo-ayakkabi", name: "Taksim Ayakkabı", kind: "AYAKKABI", category: "CLOTHING", district: "Beyoğlu", address: "Sıraselviler Cd. No:60, Beyoğlu", lat: 41.0364, lng: 28.9877, unitPriceKurus: 25000, balance: 5, closedNow: true, joinedDaysAgo: 160,
    listings: [{ title: "Spor ayakkabı", category: "CLOTHING", quantity: 2, sizeInfo: "38 numara" }] },
  { slug: "demo-pide", name: "Karadeniz Pide Salonu", kind: "PIDECI", category: "FOOD", district: "Fatih", address: "Fevzipaşa Cd. No:12, Fatih", lat: 41.013, lng: 28.9497, unitPriceKurus: 9000, balance: 7, joinedDaysAgo: 140, forceTodayLast: 2,
    listings: [{ title: "Kıymalı pide dilimi", category: "FOOD", quantity: 3, untilMin: 240, dietTags: ["HELAL"] }] },
  { slug: "demo-esnaf", name: "Tarihi Esnaf Lokantası", kind: "LOKANTA", category: "FOOD", district: "Fatih", address: "Vezneciler Sk. No:7, Fatih", lat: 41.0186, lng: 28.9397, unitPriceKurus: 12000, balance: 1, joinedDaysAgo: 180, listings: [] },
  { slug: "demo-balat-firin", name: "Balat Fırın", kind: "FIRIN", category: "FOOD", district: "Fatih", address: "Vodina Cd. No:31, Fatih", lat: 41.0295, lng: 28.9484, unitPriceKurus: 5000, balance: 6, joinedDaysAgo: 110,
    listings: [
      { title: "Günlük ekmek", category: "FOOD", quantity: 8, untilMin: 90, discountPriceKurus: 2000, discountMinutes: 60, dietTags: ["VEJETARYEN", "SUTSUZ", "HELAL"] },
      { title: "Glutensiz kek", category: "FOOD", quantity: 3, untilMin: 240, dietTags: ["GLUTENSIZ", "VEJETARYEN"] },
    ] },
  { slug: "demo-ikinciel", name: "Fındıkzade Giyim", kind: "GIYIM", category: "CLOTHING", district: "Fatih", address: "Millet Cd. No:88, Fatih", lat: 41.0082, lng: 28.926, unitPriceKurus: 15000, balance: 4, joinedDaysAgo: 130,
    listings: [
      { title: "Kadın mont", category: "CLOTHING", quantity: 2, sizeInfo: "S beden" },
      { title: "Erkek gömlek", category: "CLOTHING", quantity: 2, sizeInfo: "M beden" },
    ] },
  { slug: "demo-cocuk", name: "Minik Adımlar", kind: "COCUK_GIYIM", category: "CLOTHING", district: "Fatih", address: "Şehzadebaşı Cd. No:19, Fatih", lat: 41.0165, lng: 28.9552, unitPriceKurus: 18000, balance: 3, joinedDaysAgo: 5,
    listings: [
      { title: "Çocuk montu", category: "CLOTHING", quantity: 3, sizeInfo: "5-8 yaş" },
      { title: "Çocuk botu", category: "CLOTHING", quantity: 2, sizeInfo: "28 numara" },
    ] },
  { slug: "demo-vefa-firin", name: "Vefa Fırını", kind: "FIRIN", category: "FOOD", district: "Fatih", address: "Vefa Cd. No:4, Fatih", lat: 41.0147, lng: 28.9582, unitPriceKurus: 4000, balance: 5, joinedDaysAgo: 170,
    listings: [{ title: "Simit", category: "FOOD", quantity: 6, untilMin: null, dietTags: ["HELAL", "VEJETARYEN", "SUTSUZ"] }] },
];
const bizId = (slug: string) => `demo_b_${slug.replace(/^demo-/, "")}`;
const bySlug = (slug: string) => BIZ.find((b) => b.slug === slug)!;

// ---- Üretim verisi ----
type Don = {
  id: string;
  businessId: string;
  donorId: string | null;
  units: number;
  createdAt: number;
  story: boolean;
  /** Havuzla aktarılan kaynak bağış (FIFO dışı, kalan 0). */
  pooledSource?: boolean;
  /** Havuz hedefi: kaynağın id'si. */
  pooledFromId?: string;
  remainderKurus?: number;
  amountKurus?: number;
  used: number;
};
const dons: Don[] = [];
let donSeq = 0;
const newDon = (d: Omit<Don, "id" | "used">): Don => {
  const don: Don = { ...d, id: `demo_d_${String(++donSeq).padStart(3, "0")}`, used: 0 };
  dons.push(don);
  return don;
};

const FILLER_NAMES = ["Ahmet Yılmaz", "Zeynep Arslan", "Burak Şahin", "Selin Aydın", "Emre Çelik", "Deniz Öztürk", "Ayşegül Koç", "Kerem Polat", "Gizem Aksoy", "Onur Güneş", "Merve Doğan", "Tolga Acar", "Büşra Kurt", "Cem Erdem", "Nazlı Taş", "Baran Yavuz", "İpek Korkmaz", "Seda Özkan"];

async function main() {
  console.log("Demo verisi kuruluyor (mevcut tüm veriler silinecek)...");
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE "Hold","Redemption","Reservation","Notification","Certificate","UserBadge","Goal","Donation","Listing","OtpCode","CorporateInquiry","User","Beneficiary","Business" RESTART IDENTITY CASCADE`,
  );

  // Hesaplar
  const U = {
    elif: "demo_u_elif", can: "demo_u_can", mert: "demo_u_mert", haci: "demo_u_haci", kurumsal: "demo_u_kurumsal",
  };
  const fillerIds = FILLER_NAMES.map((_, i) => `demo_u_donor${String(i + 1).padStart(2, "0")}`);
  const BEN = { ayse: "demo_ben_ayse", mert: "demo_ben_mert" };
  const anonBenIds = Array.from({ length: 14 }, (_, i) => `demo_ben_${String(i + 1).padStart(2, "0")}`);
  const MERT_CODE = "MERT8S3Z";

  await prisma.beneficiary.createMany({
    data: [
      { id: BEN.ayse, tcHash: hashTc("demo-ayse"), code: AYSE_CODE, createdAt: new Date(NOW - 40 * DAY) },
      { id: BEN.mert, tcHash: hashTc("demo-mert"), code: MERT_CODE, createdAt: new Date(NOW - 30 * DAY) },
      ...anonBenIds.map((id, i) => ({ id, tcHash: hashTc(`demo-anon-${i}`), code: `ANON${String.fromCharCode(65 + i)}${i + 10}`, createdAt: new Date(NOW - 50 * DAY) })),
    ],
  });

  // İşletmeler (saatler "şimdi"ye göre kurulur ki durumlar her koşuda aynı çıksın)
  const H = istHour(NOW);
  await prisma.business.createMany({
    data: BIZ.map((b, i) => ({
      id: bizId(b.slug),
      name: b.name,
      taxNumber: `00000010${String(i).padStart(2, "0")}`,
      category: b.category,
      kind: b.kind,
      district: b.district,
      address: b.address,
      lat: b.lat,
      lng: b.lng,
      unitPriceKurus: b.unitPriceKurus,
      balanceUnits: 0,
      qrSlug: b.slug,
      joinedAt: new Date(NOW - b.joinedDaysAgo * DAY),
      createdAt: new Date(NOW - b.joinedDaysAgo * DAY),
      openingHours: b.closedNow ? everyDay(hh(H + 3), hh(H + 13)) : everyDay(hh(H - 5), hh(H + 2 + (i % 4))),
    })),
  });

  const cashierPw = await hashPassword("kasiyer123");
  const cashierOf = (slug: string) => `demo_u_cashier${String(BIZ.findIndex((b) => b.slug === slug) + 1).padStart(2, "0")}`;
  await prisma.user.createMany({
    data: [
      { id: U.elif, name: "Elif Kaya", email: demoEmail("elif"), role: "DONOR", createdAt: new Date(NOW - 62 * DAY) },
      { id: U.can, name: "Can Demir", email: demoEmail("can"), role: "DONOR", createdAt: new Date(NOW - 1 * DAY) },
      { id: U.mert, name: "Mert Yıldız", email: demoEmail("mert"), role: "BENEFICIARY", beneficiaryId: BEN.mert },
      { id: U.haci, name: "Hacı Yılmaz", email: demoEmail("haci"), role: "BUSINESS_OWNER", businessId: bizId("demo-lokanta") },
      { id: U.kurumsal, name: "Yıldız Teknoloji A.Ş.", email: demoEmail("kurumsal"), role: "CORPORATE", createdAt: new Date(NOW - 45 * DAY) },
      ...fillerIds.map((id, i) => ({ id, name: FILLER_NAMES[i]!, email: `bagisci${String(i + 1).padStart(2, "0")}@${demoEmail("x").split("@")[1]}`, role: "DONOR" as const })),
      ...BIZ.map((b, i) => ({
        id: cashierOf(b.slug),
        name: i === 0 ? "Kasiyer Zeynep" : `Kasiyer ${i + 1}`,
        email: `kasiyer${i + 1}@askida.local`,
        passwordHash: cashierPw,
        role: "CASHIER" as const,
        businessId: bizId(b.slug),
      })),
    ],
  });

  // ---- Admin demo verisi: admin hesabı, onay bekleyen 1 işletme (+ sahibi), 2 kurumsal başvuru ----
  await prisma.business.create({
    data: {
      id: "demo_biz_bekleyen",
      name: "Yeni Başlangıç Pidecisi",
      taxNumber: "0000001999",
      category: "FOOD",
      kind: "PIDECI",
      district: "Kadıköy",
      address: "Moda Cad. No:12, Kadıköy",
      lat: 40.9876,
      lng: 29.0256,
      unitPriceKurus: 12000,
      balanceUnits: 0,
      active: false,
      qrSlug: "yeni-baslangic-pidecisi-demo",
      joinedAt: new Date(NOW - 1 * DAY),
      createdAt: new Date(NOW - 1 * DAY),
    },
  });
  await prisma.user.createMany({
    data: [
      { id: "demo_u_admin", name: "Askıda Yönetici", email: demoEmail("admin"), role: "ADMIN", createdAt: new Date(NOW - 90 * DAY) },
      { id: "demo_u_bekleyen", name: "Murat Çelik", email: "bekleyen@demo.askida.local", role: "BUSINESS_OWNER", businessId: "demo_biz_bekleyen", createdAt: new Date(NOW - 1 * DAY) },
    ],
  });
  await prisma.corporateInquiry.createMany({
    data: [
      { id: "demo_ci_1", companyName: "Boğaz Lojistik A.Ş.", contactName: "Aylin Tunç", email: "aylin@bogazlojistik.example", phone: "+905551110001", estimatedMonthlyUnits: 200, message: "Çalışanlarımız adına aylık düzenli askıda bağışı yapmak istiyoruz, nasıl ilerleyebiliriz?", createdAt: new Date(NOW - 2 * DAY) },
      { id: "demo_ci_2", companyName: "Lale Tekstil", contactName: "Kemal Aras", email: "kemal@laletekstil.example", estimatedMonthlyUnits: 60, message: "Giyim kategorisinde kurumsal bağış ve aylık etki raporu hakkında bilgi almak istiyoruz.", createdAt: new Date(NOW - 5 * HOUR) },
    ],
  });

  // ---- Bağışlar ----
  // Havuzla aktarılan 2 bağış (Elif): kaynak kullanılmadan 40+ gün bekledi, yoğun işletmeye aktarıldı.
  const poolPairs = [
    { from: "demo-corbaci", to: "demo-lokanta", units: 2, ageDays: 45, movedDaysAgo: 12 },
    { from: "demo-balat-firin", to: "demo-pide", units: 2, ageDays: 40, movedDaysAgo: 9 },
  ];
  const pooledMeta: { source: Don; child: Don; remainderKurus: number }[] = [];
  for (const p of poolPairs) {
    const src = newDon({ businessId: bizId(p.from), donorId: U.elif, units: p.units, createdAt: serviceMoment(p.ageDays), story: false, pooledSource: true });
    const srcBiz = bySlug(p.from), dstBiz = bySlug(p.to);
    const value = remainingValueKurus({ units: src.units, amountKurus: src.units * srcBiz.unitPriceKurus, remainingUnits: src.units });
    const conv = convertToUnits(value, dstBiz.unitPriceKurus);
    const child = newDon({ businessId: bizId(p.to), donorId: U.elif, units: conv.units, createdAt: serviceMoment(p.movedDaysAgo), story: false, pooledFromId: src.id, remainderKurus: conv.remainderKurus, amountKurus: conv.units * dstBiz.unitPriceKurus });
    pooledMeta.push({ source: src, child, remainderKurus: conv.remainderKurus });
  }

  // Karadeniz Pide: Elif'in 2 birimi en son tüketilen birimler (bugün ulaştı); ardından kalan 7 birim yeni bağışlardan.
  const pideId = bizId("demo-pide");
  newDon({ businessId: pideId, donorId: U.elif, units: 2, createdAt: NOW - 50 * HOUR, story: true });
  for (const u of [3, 2, 2]) newDon({ businessId: pideId, donorId: pick(fillerIds), units: u, createdAt: NOW - rint(2, 30) * HOUR, story: rnd() < 0.4 });

  // Elif'in diğer 20 bağışı (toplam 23 = 2 aktarılan + Karadeniz + 20); bugün/yakın zamanlılar Karadeniz dışında.
  const elifBizSlugs = ["demo-lokanta", "demo-esnaf", "demo-vefa-firin", "demo-balat-firin", "demo-kafe", "demo-giyim", "demo-ikinciel", "demo-cocuk", "demo-lokanta", "demo-esnaf", "demo-vefa-firin", "demo-bufe", "demo-lokanta", "demo-balat-firin", "demo-corbaci", "demo-giyim", "demo-esnaf", "demo-lokanta", "demo-vefa-firin", "demo-kafe"];
  for (const [i, slug] of elifBizSlugs.entries()) {
    const age = Math.min(58, 1 + Math.floor((i / elifBizSlugs.length) * 58) + rint(0, 2));
    newDon({ businessId: bizId(slug), donorId: U.elif, units: pick([1, 1, 1, 2]), createdAt: clampPast(serviceMoment(age)), story: rnd() < 0.55 });
  }

  // Kurumsal: bu ay ~30 bağış (Karadeniz hariç).
  const corpSlugs = BIZ.map((b) => b.slug).filter((s) => s !== "demo-pide");
  for (let i = 0; i < 30; i++) {
    const t = monthStart + Math.floor(rnd() * Math.max(1, NOW - 3 * HOUR - monthStart));
    newDon({ businessId: bizId(pick(corpSlugs)), donorId: U.kurumsal, units: rint(1, 2), createdAt: clampPast(t, 180), story: rnd() < 0.3 });
  }

  // Diğer bağışlar: işletme başına ~16-24 (anonim QR bağışı dahil), Karadeniz'de en fazla 4 gün öncesine kadar.
  const extra = 300 - dons.length;
  const weights = BIZ.map(() => 0.6 + rnd());
  const wsum = weights.reduce((a, b) => a + b, 0);
  for (const [i, b] of BIZ.entries()) {
    const n = Math.max(10, Math.round((weights[i]! / wsum) * extra));
    for (let k = 0; k < n; k++) {
      const minAge = b.slug === "demo-pide" ? 4 : 0;
      const age = minAge + Math.floor(Math.pow(rnd(), 0.9) * (59 - minAge));
      const donor = rnd() < 0.3 ? null : pick(fillerIds);
      newDon({ businessId: bizId(b.slug), donorId: donor, units: pick([1, 1, 1, 1, 1, 2]), createdAt: clampPast(serviceMoment(age), 60 + k), story: rnd() < 0.4 });
    }
  }
  // Tünel Büfe tükendi: son bağışları en az 1 gün öncesinde olsun (tamamı tüketilir).
  for (const d of dons) if (d.businessId === bizId("demo-bufe") && d.createdAt > NOW - DAY) d.createdAt = NOW - DAY - rint(1, 20) * HOUR;

  // ---- Kullanımlar (FIFO) ----
  type Red = { id: string; businessId: string; cashierId: string; beneficiaryId: string | null; listingId: string | null; donationId: string | null; at: number; donorId: string | null };
  const reds: Red[] = [];
  let redSeq = 0;
  const benUsed = new Set<string>();
  const benPool = [...anonBenIds, BEN.mert];

  for (const b of BIZ) {
    const bid = bizId(b.slug);
    const list = dons.filter((d) => d.businessId === bid && !d.pooledSource).sort((a, c) => a.createdAt - c.createdAt || a.id.localeCompare(c.id));
    const units: Don[] = list.flatMap((d) => Array.from({ length: d.units }, () => d));
    const consumedN = units.length - b.balance;
    if (consumedN < 0) throw new Error(`${b.name}: bağış birimi (${units.length}) hedef bakiyeden (${b.balance}) az`);
    const cap = NOW - 15 * MIN;
    let prev = 0;
    const times: number[] = [];
    for (let k = 0; k < consumedN; k++) {
      const don = units[k]!;
      const delay = (0.5 + Math.pow(rnd(), 2) * 40) * HOUR;
      let r = snapToService(don.createdAt + delay);
      r = Math.max(r, prev + rint(2, 25) * MIN);
      times.push(r);
      prev = r;
    }
    // Bugüne zorlanan son birimler (Mert / Elif).
    const forced = b.forceTodayLast ?? 0;
    for (let j = 0; j < forced && consumedN - forced + j >= 0; j++) {
      const idx = consumedN - forced + j;
      const desired = Math.max(todayStart + 5 * MIN, NOW - (95 - j * 25) * MIN);
      times[idx] = Math.max(desired, (times[idx - 1] ?? 0) + MIN);
    }
    // Gelecekte kalanlar: sondan geriye doğru "şimdi"ye sığdır.
    for (let k = consumedN - 1; k >= 0; k--) {
      const limit = k === consumedN - 1 ? cap : times[k + 1]! - MIN;
      if (times[k]! > limit) times[k] = limit;
    }
    for (let k = 0; k < consumedN; k++) {
      const don = units[k]!;
      if (don.createdAt > times[k]! - 10 * MIN) don.createdAt = times[k]! - 10 * MIN - rint(0, 30) * MIN;
      don.used++;
      // İhtiyaç sahibi: yaklaşık %35'i kayıtlı kullanıcı; kişi başı günde 1 (Mert bugün yalnızca zorlanan kayıtta).
      let beneficiaryId: string | null = null;
      const isMertForced = b.slug === "demo-lokanta" && k === consumedN - 1;
      if (isMertForced) beneficiaryId = BEN.mert;
      else if (rnd() < 0.35) {
        const cand = pick(benPool);
        const key = `${cand}|${istDay(times[k]!)}`;
        const mertToday = cand === BEN.mert && istDay(times[k]!) === istDay(NOW);
        if (!benUsed.has(key) && !mertToday) {
          benUsed.add(key);
          beneficiaryId = cand;
        }
      }
      if (isMertForced) benUsed.add(`${BEN.mert}|${istDay(times[k]!)}`);
      reds.push({ id: `demo_r_${String(++redSeq).padStart(4, "0")}`, businessId: bid, cashierId: cashierOf(b.slug), beneficiaryId, listingId: null, donationId: don.id, at: times[k]!, donorId: don.donorId });
    }
  }

  // Geçmiş ilanlar (süresi dolmuş) ve ilandan yapılan kullanımlar: şeffaflık satırı için.
  type PastListing = { id: string; businessId: string; title: string; category: Category; at: number };
  const pastListings: PastListing[] = [];
  for (const b of BIZ) {
    if (b.listings.length === 0) continue;
    for (let j = 0; j < 3; j++) {
      const age = 3 + j * 7 + rint(0, 3);
      const l: PastListing = { id: `demo_pl_${b.slug.replace(/^demo-/, "")}_${j}`, businessId: bizId(b.slug), title: b.listings[j % b.listings.length]!.title, category: b.listings[j % b.listings.length]!.category, at: todayStart - age * DAY + 20 * HOUR };
      pastListings.push(l);
      const n = rint(2, 4);
      for (let q = 0; q < n; q++) {
        reds.push({ id: `demo_r_${String(++redSeq).padStart(4, "0")}`, businessId: l.businessId, cashierId: cashierOf(b.slug), beneficiaryId: null, listingId: l.id, donationId: null, at: l.at - 150 * MIN + q * 20 * MIN + rint(0, 10) * MIN, donorId: null });
      }
    }
  }

  // ---- Yazma ----
  const nowDate = new Date(NOW);
  const liveListings: Prisma.ListingCreateManyInput[] = [];
  for (const b of BIZ) {
    for (const [j, l] of b.listings.entries()) {
      const cancelled = l.cancelledMinAgo !== undefined;
      liveListings.push({
        id: `demo_l_${b.slug.replace(/^demo-/, "")}_${j}`,
        businessId: bizId(b.slug),
        title: l.title,
        category: l.category,
        quantity: l.quantity,
        source: "SURPLUS",
        availableUntil: l.untilMin == null ? null : new Date(NOW + l.untilMin * MIN),
        discountPriceKurus: l.discountPriceKurus ?? null,
        discountMinutes: l.discountMinutes ?? 60,
        dietTags: l.dietTags ?? [],
        sizeInfo: l.sizeInfo ?? null,
        active: !cancelled,
        cancelledAt: cancelled ? new Date(NOW - l.cancelledMinAgo! * MIN) : null,
        cancelReason: cancelled ? l.cancelReason ?? null : null,
        createdAt: new Date(NOW - (30 + j * 10) * MIN),
      });
    }
  }
  for (const l of pastListings) {
    liveListings.push({ id: l.id, businessId: l.businessId, title: l.title, category: l.category, quantity: 0, source: "SURPLUS", availableUntil: new Date(l.at), active: false, createdAt: new Date(l.at - 6 * HOUR) });
  }
  await prisma.listing.createMany({ data: liveListings });

  const donRows = (list: Don[]): Prisma.DonationCreateManyInput[] =>
    list.map((d) => {
      const unitPrice = BIZ.find((b) => bizId(b.slug) === d.businessId)!.unitPriceKurus;
      const amountKurus = d.amountKurus ?? d.units * unitPrice;
      const pooledChild = d.pooledFromId !== undefined;
      const at = new Date(Math.min(d.createdAt, NOW - MIN));
      return {
        id: d.id,
        donorId: d.donorId,
        businessId: d.businessId,
        units: d.units,
        amountKurus,
        commissionKurus: pooledChild ? 0 : commissionKurus(amountKurus),
        status: "PAID",
        paymentProvider: pooledChild ? "pool" : "mock",
        paymentRef: pooledChild ? null : `mock-${d.id}`,
        idempotencyKey: pooledChild ? `pool-${d.pooledFromId}` : `demo-${d.id}`,
        createdAt: at,
        paidAt: new Date(at.getTime() + 30_000),
        remainingUnits: d.pooledSource ? 0 : d.units - d.used,
        storyConsent: d.story,
        pooledFromId: d.pooledFromId ?? null,
        pooledRemainderKurus: d.remainderKurus ?? 0,
      };
    });
  await prisma.donation.createMany({ data: donRows(dons.filter((d) => d.pooledFromId === undefined)) });
  await prisma.donation.createMany({ data: donRows(dons.filter((d) => d.pooledFromId !== undefined)) });

  reds.sort((a, c) => a.at - c.at);
  await prisma.redemption.createMany({
    data: reds.map((r) => ({
      id: r.id, businessId: r.businessId, cashierId: r.cashierId, beneficiaryId: r.beneficiaryId, listingId: r.listingId, donationId: r.donationId,
      createdAt: new Date(Math.min(r.at, NOW - MIN)),
    })),
  });

  // Bakiye = Σ remainingUnits (aktarılan kaynaklar 0).
  const remByBiz = new Map<string, number>();
  for (const d of dons) if (!d.pooledSource) remByBiz.set(d.businessId, (remByBiz.get(d.businessId) ?? 0) + d.units - d.used);
  for (const b of BIZ) await prisma.business.update({ where: { id: bizId(b.slug) }, data: { balanceUnits: remByBiz.get(bizId(b.slug)) ?? 0 } });

  // ---- Elif: bildirimler + sertifika ----
  const bizByIdMap = new Map(BIZ.map((b) => [bizId(b.slug), b]));
  const elifReds = reds.filter((r) => r.donorId === U.elif && r.donationId);
  const notes: Prisma.NotificationCreateManyInput[] = [];
  for (const r of elifReds) {
    if (r.at < NOW - 30 * DAY) continue;
    const b = bizByIdMap.get(r.businessId)!;
    const unit = b.category === "FOOD" ? "1 porsiyon" : "1 giyim ürünü";
    const at = Math.min(r.at, NOW - MIN);
    const sameDay = istDay(at) === istDay(NOW);
    const when = sameDay ? `bugün ${new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(at)}'de` : dayPartLabel(new Date(at), nowDate);
    notes.push({
      userId: U.elif, type: "DONATION_USED", title: "Bağışın ulaştı",
      body: `Bıraktığın ${unit} ${when} ${locativeTr(b.district)} bir kişiye ulaştı.`,
      data: { donationId: r.donationId, businessId: r.businessId, redemptionId: r.id },
      readAt: NOW - at > 2 * DAY ? new Date(at + HOUR) : null,
      createdAt: new Date(at),
    });
  }
  for (const m of pooledMeta) {
    const from = bizByIdMap.get(m.source.businessId)!, to = bizByIdMap.get(m.child.businessId)!;
    notes.push({
      userId: U.elif, type: "POOL_TRANSFER", title: "Bağışın aktarıldı",
      body: `${locativeTr(from.name)}ki kullanılmayan ${m.source.units} askın, ihtiyacın daha yoğun olduğu ${to.name}'e aktarıldı.`,
      data: { donationId: m.source.id, fromBusinessId: m.source.businessId, toBusinessId: m.child.businessId },
      readAt: new Date(m.child.createdAt + 3 * HOUR),
      createdAt: new Date(m.child.createdAt),
    });
  }
  await prisma.notification.createMany({ data: notes });

  const elifDons = dons.filter((d) => d.donorId === U.elif && d.pooledFromId === undefined);
  const elifTotal = elifDons.reduce((s, d) => s + d.units, 0);
  const elifUsed = elifReds.length;
  const elifDistricts = [...new Set(dons.filter((d) => d.donorId === U.elif).map((d) => bizByIdMap.get(d.businessId)!.district))].sort((a, b) => a.localeCompare(b, "tr"));
  await prisma.certificate.create({
    data: { code: "ELF7K2M9QA", userId: U.elif, displayName: "Elif K.", totalUnits: elifTotal, usedUnits: elifUsed, districts: elifDistricts, issuedAt: new Date(NOW - 3 * DAY) },
  });

  // ---- Ayırmalar: yanıt puanı ve gün sonu özeti için (son 25 gün + bugün) ----
  // Deterministik: işletme sırasına göre; teslim oranı ≈ %85-92. Kodlar yalnızca bilgi amaçlıdır (hepsi sona ermiş).
  const holdRows: Prisma.HoldCreateManyInput[] = [];
  const holdBen = (i: number) => anonBenIds[i % anonBenIds.length]!;
  let holdSeq = 0;
  for (const [bi, b] of BIZ.entries()) {
    const used = bi === 0 ? 12 : 4 + (bi % 3);
    const expired = bi === 0 ? 1 : bi % 2;
    const mk = (status: "USED" | "EXPIRED", createdAt: number) => {
      holdSeq++;
      holdRows.push({
        id: `demo_h_${String(holdSeq).padStart(3, "0")}`,
        code: String(100000 + ((holdSeq * 7919) % 900000)),
        beneficiaryId: holdBen(holdSeq),
        businessId: bizId(b.slug),
        listingId: null,
        status,
        createdAt: new Date(createdAt),
        expiresAt: new Date(createdAt + 30 * MIN),
      });
    };
    for (let k = 0; k < used; k++) mk("USED", NOW - (2 + ((k * 5 + bi) % 24)) * DAY - (k % 3) * HOUR);
    for (let k = 0; k < expired; k++) mk("EXPIRED", NOW - (3 + ((k * 7 + bi) % 20)) * DAY - 5 * HOUR);
    // Bugün (yalnızca bugüne sığıyorsa): Hacı Lokantası için 2 teslim + 1 kaçırılan.
    if (bi === 0) {
      for (const [status, minAgo] of [["USED", 150], ["USED", 95], ["EXPIRED", 70]] as const) {
        const at = NOW - minAgo * MIN;
        if (at >= todayStart) mk(status, at);
      }
    }
  }
  await prisma.hold.createMany({ data: holdRows });

  // ---- Mahalle hedefleri (bu ay, İstanbul) ----
  const month = istanbulDay(nowDate).slice(0, 7);
  await prisma.goal.createMany({
    data: [
      { id: "demo_goal_fatih", district: "Fatih", title: "Fatih'te bu ay 150 porsiyon", target: 150, month },
      { id: "demo_goal_beyoglu", district: "Beyoğlu", title: "Beyoğlu'nda bu ay 200 porsiyon", target: 200, month },
    ],
  });

  // Elif'in kazandığı rozetler (sessiz: geçmişten gelen kazanım için bildirim üretilmez).
  const elifBadges = await syncBadges(U.elif, { notify: false });

  // ---- Özet ----
  const [nDon, nRed, nBiz, mertToday, corpMonth] = await Promise.all([
    prisma.donation.count(),
    prisma.redemption.count(),
    prisma.business.count(),
    prisma.redemption.count({ where: { beneficiaryId: BEN.mert, createdAt: { gte: new Date(todayStart) } } }),
    prisma.donation.count({ where: { donorId: U.kurumsal, createdAt: { gte: new Date(monthStart) } } }),
  ]);
  console.log("---- Demo verisi hazır ----");
  console.log(`İşletme: ${nBiz} · bağış: ${nDon} (Elif ${dons.filter((d) => d.donorId === U.elif).length}, havuz aktarımı ${pooledMeta.length}) · kullanım: ${nRed}`);
  console.log(`Elif: ${elifTotal} birim bağış, ${elifUsed} ulaştı, ${notes.length} bildirim, sertifika ELF7K2M9QA`);
  console.log(`Kurumsal bu ay bağış: ${corpMonth} · Mert bugünkü kullanım: ${mertToday} (hak dolu)`);
  console.log(`Ayırma: ${holdRows.length} · hedef: 2 · Elif rozeti: ${elifBadges.length}`);
  console.log(`Ayşe teyze (kayıtsız, QR kart): kod ${AYSE_CODE}`);
  console.log("Demo girişi: POST /demo/login {role: elif|can|ayse|mert|haci|kurumsal|admin}; kasiyer: kasiyer1@askida.local / kasiyer123 (Hacı Lokantası)");
  console.log("Not: açık/kapalı saatleri şu ana göre kuruldu; durumları tazelemek için seed:demo'yu yeniden çalıştırın.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
