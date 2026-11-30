import { test } from "node:test";
import assert from "node:assert/strict";
import { computeBusinessStatus } from "./business-status.js";

const free = { phase: "FREE" as const, quantity: 2, cancelled: false };
const disc = { phase: "DISCOUNT" as const, quantity: 2, cancelled: false };

test("3 ve üzeri FULL, 1-2 LOW, 0 SOLD_OUT", () => {
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 3, listings: [] }), "FULL");
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 12, listings: [free] }), "FULL");
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 2, listings: [] }), "LOW");
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 1, listings: [] }), "LOW");
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 0, listings: [] }), "SOLD_OUT");
});

test("saat dışı CLOSED, stok olsa bile; saat bilinmiyorsa açık sayılır", () => {
  assert.equal(computeBusinessStatus({ openNow: false, availableNow: 9, listings: [disc] }), "CLOSED");
  assert.equal(computeBusinessStatus({ openNow: false, availableNow: 0, listings: [] }), "CLOSED");
  assert.equal(computeBusinessStatus({ openNow: null, availableNow: 5, listings: [] }), "FULL");
});

test("son saat indirimli ilan varsa DISCOUNT; iptal edilmiş ya da tükenmiş ilan sayılmaz", () => {
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 5, listings: [disc] }), "DISCOUNT");
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 1, listings: [disc] }), "DISCOUNT");
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 5, listings: [{ ...disc, cancelled: true }] }), "FULL");
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 5, listings: [{ ...disc, quantity: 0 }] }), "FULL");
});

test("ayırmalar düşünce stok tükenir: availableNow 0 iken indirim ilanı olsa da SOLD_OUT", () => {
  assert.equal(computeBusinessStatus({ openNow: true, availableNow: 0, listings: [disc] }), "SOLD_OUT");
});
