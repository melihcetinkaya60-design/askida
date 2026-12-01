import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adminDecision, businessReviewStatus, ownerDecision, staffRemovalDecision } from "./access.js";

describe("adminDecision", () => {
  it("kullanıcı yoksa 401", () => assert.deepEqual(adminDecision(null), { ok: false, status: 401, error: "Oturum geçersiz, lütfen tekrar giriş yapın" }));
  it("yalnızca ADMIN geçer", () => {
    assert.equal(adminDecision({ role: "ADMIN", businessId: null }).ok, true);
    for (const role of ["DONOR", "BUSINESS_OWNER", "CASHIER", "BENEFICIARY", "CORPORATE"] as const) {
      const d = adminDecision({ role, businessId: "b1" });
      assert.equal(d.ok, false);
      if (!d.ok) assert.equal(d.status, 403);
    }
  });
});

describe("ownerDecision", () => {
  it("sahip + işletme gerekir", () => {
    assert.equal(ownerDecision({ role: "BUSINESS_OWNER", businessId: "b1" }).ok, true);
    assert.equal(ownerDecision({ role: "BUSINESS_OWNER", businessId: null }).ok, false);
    assert.equal(ownerDecision({ role: "CASHIER", businessId: "b1" }).ok, false);
    assert.equal(ownerDecision({ role: "ADMIN", businessId: "b1" }).ok, false);
  });
  it("kullanıcı yoksa 401", () => {
    const d = ownerDecision(null);
    assert.equal(!d.ok && d.status, 401);
  });
});

describe("staffRemovalDecision", () => {
  const owner = { id: "o1", businessId: "b1" };
  it("kendini kaldıramaz (403)", () => {
    const d = staffRemovalDecision(owner, { id: "o1", role: "BUSINESS_OWNER", businessId: "b1" }, "o1");
    assert.equal(!d.ok && d.status, 403);
  });
  it("kendi işletmesinin kasiyerini kaldırabilir", () => {
    assert.equal(staffRemovalDecision(owner, { id: "c1", role: "CASHIER", businessId: "b1" }, "c1").ok, true);
  });
  it("başka işletmenin kasiyeri, başka sahip ve olmayan kullanıcı 404", () => {
    for (const t of [{ id: "c2", role: "CASHIER" as const, businessId: "b2" }, { id: "o2", role: "BUSINESS_OWNER" as const, businessId: "b1" }, { id: "x", role: "DONOR" as const, businessId: null }, null]) {
      const d = staffRemovalDecision(owner, t, t?.id ?? "yok");
      assert.equal(!d.ok && d.status, 404);
    }
  });
});

describe("businessReviewStatus", () => {
  it("durumları ayırır", () => {
    assert.equal(businessReviewStatus({ active: true, approvedAt: null, rejectedReason: null }), "active");
    assert.equal(businessReviewStatus({ active: false, approvedAt: null, rejectedReason: null }), "pending");
    assert.equal(businessReviewStatus({ active: false, approvedAt: null, rejectedReason: "Eksik belge" }), "inactive");
    assert.equal(businessReviewStatus({ active: false, approvedAt: new Date(), rejectedReason: null }), "inactive");
  });
});
