import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_NOTIFICATION_PREFS, type NotificationPrefs } from "@askida/shared";
import { digestTexts, normalizePrefs, planNotification, prefKeyOf, notifyUser } from "./notify.js";

const prefs = (over: Partial<NotificationPrefs> = {}, types: Partial<NotificationPrefs["types"]> = {}): NotificationPrefs => ({
  ...DEFAULT_NOTIFICATION_PREFS,
  ...over,
  types: { ...DEFAULT_NOTIFICATION_PREFS.types, ...types },
});
const used = { userId: "u1", type: "DONATION_USED", title: "Bağışın ulaştı", body: "x" } as const;

test("varsayılanlar: hepsi açık, sessiz saat ve özet kapalı", () => {
  const p = normalizePrefs(null);
  assert.deepEqual(p, DEFAULT_NOTIFICATION_PREFS);
  assert.equal(p.dailyDigest, false);
  assert.equal(p.quietHours.enabled, false);
});

test("bozuk/eksik kayıt varsayılana tamamlanır", () => {
  const p = normalizePrefs({ types: { BADGE: false }, dailyDigest: true, quietHours: "x" });
  assert.equal(p.types.BADGE, false);
  assert.equal(p.types.POOL, true);
  assert.equal(p.dailyDigest, true);
  assert.deepEqual(p.quietHours, DEFAULT_NOTIFICATION_PREFS.quietHours);
});

test("POOL_* üç tür de POOL tercihine bağlı", () => {
  for (const t of ["POOL_TRANSFER", "POOL_IN", "POOL_OUT"] as const) assert.equal(prefKeyOf(t), "POOL");
  const off = prefs({}, { POOL: false });
  assert.equal(planNotification(off, { ...used, type: "POOL_IN" }, "2026-11-30", null).kind, "skip");
});

test("kapalı tür oluşturulmaz, açık tür oluşturulur", () => {
  assert.equal(planNotification(prefs({}, { BADGE: false }), { ...used, type: "BADGE" }, "d", null).kind, "skip");
  assert.equal(planNotification(prefs(), { ...used, type: "BADGE" }, "d", null).kind, "create");
});

test("özet kapalıyken DONATION_USED tek tek oluşur", () => {
  const plan = planNotification(prefs(), used, "2026-11-30", { id: "n1", count: 3 });
  assert.equal(plan.kind, "create");
});

test("özet açık: ilk bildirim özet olarak oluşur, aynı gün sonrakiler birleşir", () => {
  const p = prefs({ dailyDigest: true });
  const first = planNotification(p, used, "2026-11-30", null);
  assert.ok(first.kind === "create");
  assert.equal(first.data.title, "Bugün 1 askın ulaştı");
  assert.deepEqual(first.data.data, { digest: true, day: "2026-11-30", count: 1 });
  const second = planNotification(p, used, "2026-11-30", { id: "n1", count: 1 });
  assert.ok(second.kind === "merge");
  assert.equal(second.id, "n1");
  assert.equal(second.count, 2);
  assert.equal(second.title, digestTexts(2).title);
});

test("özet yalnızca DONATION_USED için; diğer türler tek tek", () => {
  const p = prefs({ dailyDigest: true });
  assert.equal(planNotification(p, { ...used, type: "BADGE" }, "d", { id: "n1", count: 1 }).kind, "create");
});

test("özet açık ama DONATION_USED kapalıysa hiçbir şey oluşmaz", () => {
  assert.equal(planNotification(prefs({ dailyDigest: true }, { DONATION_USED: false }), used, "d", null).kind, "skip");
});

test("notifyUser: aynı günkü özeti günceller (sahte veritabanı)", async () => {
  const created: unknown[] = [];
  const updated: { id: string; data: { title: string } }[] = [];
  let digestRow: { id: string; data: unknown } | null = null;
  const db = {
    user: { findUnique: async () => ({ notificationPrefs: prefs({ dailyDigest: true }) }) },
    notification: {
      findFirst: async () => digestRow,
      create: async ({ data }: { data: { data: unknown } }) => {
        created.push(data);
        digestRow = { id: "n1", data: data.data };
      },
      update: async (a: { where: { id: string }; data: { title: string } }) => {
        updated.push({ id: a.where.id, data: a.data });
      },
    },
  };
  const at = new Date("2026-11-30T10:00:00Z");
  assert.equal(await notifyUser(db as never, used, at), "created");
  assert.equal(await notifyUser(db as never, used, at), "merged");
  assert.equal(created.length, 1);
  assert.equal(updated[0]!.data.title, "Bugün 2 askın ulaştı");
});
