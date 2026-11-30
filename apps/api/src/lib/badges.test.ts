import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateBadges, type BadgeStats } from "./badges.js";

const none: BadgeStats = { donations: 0, reached: 0, clothingDonations: 0, maxDistrictDonations: 0, donationMonths: 0, poolConsentDonations: 0 };
const by = (s: BadgeStats) => Object.fromEntries(evaluateBadges(s).map((b) => [b.key, b]));

test("hiç bağış yok: hiçbir rozet kazanılmamış, ilerleme 0", () => {
  const b = by(none);
  for (const x of Object.values(b)) {
    assert.equal(x.earned, false);
    assert.equal(x.progress.current, 0);
  }
  assert.equal(Object.keys(b).length, 7);
});

test("İlk askı: 1 bağış", () => assert.equal(by({ ...none, donations: 1 }).FIRST!.earned, true));

test("10 / 50 kişiye ulaştı eşikleri ve ilerleme", () => {
  const b9 = by({ ...none, reached: 9 });
  assert.equal(b9.REACHED_10!.earned, false);
  assert.deepEqual(b9.REACHED_10!.progress, { current: 9, target: 10 });
  const b10 = by({ ...none, reached: 10 });
  assert.equal(b10.REACHED_10!.earned, true);
  assert.equal(b10.REACHED_50!.earned, false);
  assert.deepEqual(b10.REACHED_50!.progress, { current: 10, target: 50 });
  assert.equal(by({ ...none, reached: 80 }).REACHED_50!.progress.current, 50, "ilerleme hedefi aşmaz");
});

test("Kış montu, Mahalle dostu (≥5), Sadık bağışçı (3 ay), Havuz kahramanı (≥10)", () => {
  assert.equal(by({ ...none, clothingDonations: 1 }).WINTER_COAT!.earned, true);
  assert.equal(by({ ...none, maxDistrictDonations: 4 }).NEIGHBOR_FRIEND!.earned, false);
  assert.equal(by({ ...none, maxDistrictDonations: 5 }).NEIGHBOR_FRIEND!.earned, true);
  assert.equal(by({ ...none, donationMonths: 2 }).LOYAL_DONOR!.earned, false);
  assert.equal(by({ ...none, donationMonths: 3 }).LOYAL_DONOR!.earned, true);
  assert.equal(by({ ...none, poolConsentDonations: 9 }).POOL_HERO!.earned, false);
  assert.equal(by({ ...none, poolConsentDonations: 10 }).POOL_HERO!.earned, true);
});

test("earnedAt yalnızca kazanılmış rozetlerde ve kayıtlıysa döner", () => {
  const at = new Date("2026-11-01T09:00:00Z");
  const list = evaluateBadges({ ...none, donations: 1 }, new Map([["FIRST", at], ["REACHED_10", at]]));
  assert.equal(list.find((b) => b.key === "FIRST")!.earnedAt, at.toISOString());
  assert.equal(list.find((b) => b.key === "REACHED_10")!.earnedAt, undefined);
});
