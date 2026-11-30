import { test } from "node:test";
import assert from "node:assert/strict";
import { HOLD_MINUTES } from "@askida/shared";
import { effectiveHoldStatus, generateHoldCode, holdExpiresAt, isHoldActive } from "./holds.js";

const T0 = new Date("2026-11-30T12:00:00Z");

test("ayırma 30 dakika sonra sona erer", () => {
  assert.equal(HOLD_MINUTES, 30);
  assert.equal(holdExpiresAt(T0).getTime() - T0.getTime(), 30 * 60_000);
});

test("lazy sona erme: süre dolunca ACTIVE etkin olarak EXPIRED", () => {
  const h = { status: "ACTIVE" as const, expiresAt: holdExpiresAt(T0) };
  assert.equal(effectiveHoldStatus(h, new Date(T0.getTime() + 29 * 60_000)), "ACTIVE");
  assert.equal(isHoldActive(h, new Date(T0.getTime() + 29 * 60_000 + 59_000)), true);
  assert.equal(effectiveHoldStatus(h, new Date(T0.getTime() + 30 * 60_000)), "EXPIRED");
  assert.equal(isHoldActive(h, new Date(T0.getTime() + 31 * 60_000)), false);
});

test("kullanılmış / iptal edilmiş ayırma süreden etkilenmez", () => {
  const past = new Date(T0.getTime() - 1);
  assert.equal(effectiveHoldStatus({ status: "USED", expiresAt: past }, T0), "USED");
  assert.equal(effectiveHoldStatus({ status: "CANCELLED", expiresAt: past }, T0), "CANCELLED");
});

test("kod 6 haneli ve kullanımdakilerle çakışmaz", () => {
  const seq = [7, 7, 123456];
  let i = 0;
  const code = generateHoldCode(new Set(["000007"]), () => seq[i++]!);
  assert.equal(code, "123456");
  assert.match(generateHoldCode(new Set())!, /^\d{6}$/);
  assert.equal(generateHoldCode(new Set(["000000"]), () => 0), null);
});
