import { test } from "node:test";
import assert from "node:assert/strict";
import { prisma } from "../db.js";
import {
  chooseTarget,
  convertToUnits,
  isEligibleForPool,
  remainingValueKurus,
  runPool,
  type PoolBusiness,
  type PoolDonation,
} from "./pool.js";

const NOW = new Date("2026-12-31T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

const donation = (over: Partial<PoolDonation> = {}): PoolDonation => ({
  status: "PAID",
  remainingUnits: 2,
  poolConsent: true,
  paidAt: daysAgo(40),
  businessRecentUsage: 0,
  ...over,
});

test("uygunluk: yaş, izin, kalan birim, durum ve yakın kullanım", () => {
  assert.equal(isEligibleForPool(donation(), NOW), true);
  assert.equal(isEligibleForPool(donation({ paidAt: daysAgo(29) }), NOW), false, "30 günden genç");
  assert.equal(isEligibleForPool(donation({ paidAt: daysAgo(30) }), NOW), true, "tam 30 gün");
  assert.equal(isEligibleForPool(donation({ poolConsent: false }), NOW), false, "izin yok");
  assert.equal(isEligibleForPool(donation({ remainingUnits: 0 }), NOW), false);
  assert.equal(isEligibleForPool(donation({ status: "PENDING" }), NOW), false);
  assert.equal(isEligibleForPool(donation({ paidAt: null }), NOW), false);
  assert.equal(isEligibleForPool(donation({ businessRecentUsage: 1 }), NOW), false, "işletmede yakın kullanım var");
  assert.equal(isEligibleForPool(donation({ paidAt: daysAgo(10) }), NOW, 7), true, "poolDays ayarlanabilir");
});

const biz = (id: string, over: Partial<PoolBusiness> = {}): PoolBusiness => ({
  id,
  category: "FOOD",
  active: true,
  lat: 41.0,
  lng: 29.0,
  unitPriceKurus: 10000,
  recentUsage: 1,
  ...over,
});
const src = { id: "src", category: "FOOD" as const, lat: 41.0, lng: 29.0 };

test("hedef seçimi: kategori, aktiflik, 3 km, en çok kullanım sonra en yakın", () => {
  assert.equal(chooseTarget(src, [biz("a", { category: "CLOTHING" })]), null, "kategori farklı");
  assert.equal(chooseTarget(src, [biz("a", { active: false })]), null, "pasif");
  assert.equal(chooseTarget(src, [biz("a", { lat: 41.05 })]), null, "3 km dışı (~5,5 km)");
  assert.equal(chooseTarget(src, [biz("a", { recentUsage: 0 })]), null, "kullanımı olmayan hedef değil");
  assert.equal(chooseTarget(src, [biz("src")]), null, "kendisi hedef olamaz");

  const near = biz("near", { lat: 41.005, recentUsage: 3 });
  const far = biz("far", { lat: 41.02, recentUsage: 3 }); // ~2.2 km
  const busy = biz("busy", { lat: 41.02, recentUsage: 9 });
  assert.equal(chooseTarget(src, [far, near])?.id, "near", "eşit kullanımda en yakın");
  assert.equal(chooseTarget(src, [near, far, busy])?.id, "busy", "en çok kullanım önce gelir");
});

test("değer ve birim hesabı artan kuruşla", () => {
  // 3 birim, 270 TL -> birim 90 TL; kalan 2 -> 180 TL
  assert.equal(remainingValueKurus({ units: 3, amountKurus: 27000, remainingUnits: 2 }), 18000);
  assert.deepEqual(convertToUnits(18000, 12000), { units: 1, remainderKurus: 6000 });
  assert.deepEqual(convertToUnits(18000, 9000), { units: 2, remainderKurus: 0 });
  assert.deepEqual(convertToUnits(5000, 9000), { units: 0, remainderKurus: 5000 });
  // 1 porsiyon 33,33 TL değerinde olsa bile aşağı yuvarlanır
  assert.equal(remainingValueKurus({ units: 3, amountKurus: 10000, remainingUnits: 1 }), 3333);
});

test("idempotency: ikinci koşu aynı bağışı tekrar aktarmaz, bakiye değişmezi korunur (gerçek DB, fixture temizlenir)", async () => {
  const tag = `pooltest-${Date.now()}`;
  // Başka işletmelerden ~uzakta tek bir koordinat: yalnızca fixture'lar birbirine 3 km içinde.
  const base = { category: "FOOD" as const, district: "TestIlce", address: "Test adres 1", lat: 39.0, active: true };
  const created: { biz: string[]; users: string[]; donations: string[] } = { biz: [], users: [], donations: [] };
  try {
    const source = await prisma.business.create({
      data: { ...base, name: `${tag}-kaynak`, taxNumber: `${tag}-s`, lng: 35.0, unitPriceKurus: 12000, balanceUnits: 5, qrSlug: `${tag}-s` },
    });
    const target = await prisma.business.create({
      data: { ...base, name: `${tag}-hedef`, taxNumber: `${tag}-t`, lng: 35.01, unitPriceKurus: 9000, balanceUnits: 0, qrSlug: `${tag}-t` },
    });
    created.biz.push(source.id, target.id);
    const donor = await prisma.user.create({ data: { name: "Ayşe Test", email: `${tag}-d@test.local`, role: "DONOR" } });
    const cashier = await prisma.user.create({ data: { name: "Kasiyer", email: `${tag}-c@test.local`, role: "CASHIER", businessId: target.id } });
    const owner = await prisma.user.create({ data: { name: "Sahip", email: `${tag}-o@test.local`, role: "BUSINESS_OWNER", businessId: source.id } });
    created.users.push(donor.id, cashier.id, owner.id);

    const src = await prisma.donation.create({
      data: {
        donorId: donor.id, businessId: source.id, units: 5, amountKurus: 60000, commissionKurus: 3600, status: "PAID",
        paymentProvider: "mock", idempotencyKey: `${tag}-src`, paidAt: new Date(Date.now() - 40 * 86_400_000), remainingUnits: 5,
      },
    });
    created.donations.push(src.id);
    // Hedefte son 30 günde kullanım var.
    await prisma.redemption.create({ data: { businessId: target.id, cashierId: cashier.id } });

    const first = await runPool({ now: new Date(), onlyDonationIds: [src.id] });
    assert.equal(first.transferred, 1, JSON.stringify(first));
    const out = first.outcomes[0]!;
    // 5 × 12000 = 60000 kuruş → 9000'lik hedefte 6 birim, 6000 kuruş artan.
    assert.equal(out.status === "transferred" && out.targetUnits, 6);
    assert.equal(out.status === "transferred" && out.remainderKurus, 6000);

    const [s, t, srcDon, newDon, notes] = await Promise.all([
      prisma.business.findUniqueOrThrow({ where: { id: source.id } }),
      prisma.business.findUniqueOrThrow({ where: { id: target.id } }),
      prisma.donation.findUniqueOrThrow({ where: { id: src.id } }),
      prisma.donation.findUniqueOrThrow({ where: { idempotencyKey: `pool-${src.id}` } }),
      prisma.notification.findMany({ where: { userId: { in: [donor.id, owner.id] } } }),
    ]);
    assert.equal(srcDon.remainingUnits, 0);
    assert.equal(s.balanceUnits, 0, "kaynak bakiye düştü");
    assert.equal(t.balanceUnits, 6, "hedef bakiye arttı");
    assert.equal(newDon.remainingUnits, 6);
    assert.equal(newDon.pooledFromId, src.id);
    assert.equal(newDon.pooledRemainderKurus, 6000);
    assert.equal(newDon.commissionKurus, 0);
    assert.deepEqual(notes.map((n) => n.type).sort(), ["POOL_OUT", "POOL_TRANSFER"]);
    created.donations.push(newDon.id);

    // İkinci koşu: kaynak artık remainingUnits=0, hiçbir şey aktarılmaz.
    const second = await runPool({ now: new Date(), onlyDonationIds: [src.id, newDon.id] });
    assert.equal(second.transferred, 0, JSON.stringify(second));
    const t2 = await prisma.business.findUniqueOrThrow({ where: { id: target.id } });
    assert.equal(t2.balanceUnits, 6, "ikinci koşuda bakiye değişmedi");
    assert.equal(await prisma.donation.count({ where: { pooledFromId: src.id } }), 1);

    // Dry-run hiçbir şey yazmaz.
    const dry = await runPool({ dryRun: true, now: new Date(), onlyDonationIds: [src.id] });
    assert.equal(dry.transferred, 0);
  } finally {
    await prisma.notification.deleteMany({ where: { userId: { in: created.users } } });
    await prisma.redemption.deleteMany({ where: { businessId: { in: created.biz } } });
    await prisma.donation.deleteMany({ where: { id: { in: created.donations }, pooledFromId: { not: null } } });
    await prisma.donation.deleteMany({ where: { id: { in: created.donations } } });
    await prisma.user.deleteMany({ where: { id: { in: created.users } } });
    await prisma.business.deleteMany({ where: { id: { in: created.biz } } });
    await prisma.$disconnect();
  }
});
