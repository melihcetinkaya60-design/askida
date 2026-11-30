import { test } from "node:test";
import assert from "node:assert/strict";
import { closesAtOf } from "./opening.js";

const at = (iso: string) => new Date(`${iso}+03:00`);
// 2026-11-27 Cuma, 2026-11-28 Cumartesi.

test("açıkken bugünkü kapanış, kapalıyken null", () => {
  const h = { fri: [["09:00", "21:00"]] as [string, string][] };
  assert.equal(closesAtOf(h, at("2026-11-27T12:00:00"))?.toISOString(), at("2026-11-27T21:00:00").toISOString());
  assert.equal(closesAtOf(h, at("2026-11-27T21:00:00")), null);
  assert.equal(closesAtOf(h, at("2026-11-27T08:00:00")), null);
});

test("gece yarısını geçen aralık: akşam yarına, gece yarısından sonra bugüne bakar", () => {
  const h = { fri: [["18:00", "02:00"]] as [string, string][] };
  assert.equal(closesAtOf(h, at("2026-11-27T20:00:00"))?.toISOString(), at("2026-11-28T02:00:00").toISOString());
  assert.equal(closesAtOf(h, at("2026-11-28T01:00:00"))?.toISOString(), at("2026-11-28T02:00:00").toISOString());
});
