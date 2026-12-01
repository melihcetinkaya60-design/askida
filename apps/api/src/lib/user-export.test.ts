import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildUserExport } from "./user-export.js";

const d = new Date("2026-12-01T10:00:00Z");

describe("buildUserExport", () => {
  it("yalnızca beyaz listedeki alanları içerir; başkasının verisi ve gizli alanlar sızmaz", () => {
    const polluted = {
      exportedAt: d,
      user: { id: "u1", name: "Elif", email: "elif@x.test", phone: null, role: "DONOR" as const, createdAt: d, storyConsentDefault: true, notificationPrefs: null,
        passwordHash: "scrypt$gizli", tcHash: "tc-gizli" },
      donations: [{
        id: "d1", createdAt: d, paidAt: d, units: 3, amountKurus: 9000, commissionKurus: 540, status: "PAID" as const, remainingUnits: 1,
        poolConsent: true, storyConsent: false, business: { name: "Lokanta", district: "Fatih", taxNumber: "1234567890" }, _count: { redemptions: 2 },
        paymentRef: "pay_gizli", donorId: "baska", beneficiaryId: "ben_gizli",
      }],
      reservations: [],
      notifications: [],
      badges: [],
      certificates: [],
    };
    const out = buildUserExport(polluted);
    const json = JSON.stringify(out);
    for (const secret of ["scrypt$gizli", "tc-gizli", "1234567890", "pay_gizli", "baska", "ben_gizli", "passwordHash", "taxNumber"]) {
      assert.equal(json.includes(secret), false, secret);
    }
    assert.equal(out.profile.email, "elif@x.test");
    assert.equal(out.donations[0]!.usedUnits, 2);
    assert.equal(out.profile.notificationPrefs.dailyDigest, false);
  });
});
