import { test } from "node:test";
import assert from "node:assert/strict";
import { isOpenAt, openingHoursSchema, type OpeningHours } from "@askida/shared";

const at = (iso: string) => new Date(`${iso}+03:00`);
// 2026-11-27 Cuma, 2026-11-28 Cumartesi.

test("normal aralık", () => {
  const h: OpeningHours = { fri: [["09:00", "22:00"]] };
  assert.equal(isOpenAt(h, at("2026-11-27T09:00:00")), true);
  assert.equal(isOpenAt(h, at("2026-11-27T21:59:00")), true);
  assert.equal(isOpenAt(h, at("2026-11-27T22:00:00")), false);
  assert.equal(isOpenAt(h, at("2026-11-27T08:59:00")), false);
});

test("kapalı gün", () => {
  const h: OpeningHours = { fri: [["09:00", "22:00"]] };
  assert.equal(isOpenAt(h, at("2026-11-28T12:00:00")), false);
  assert.equal(isOpenAt({}, at("2026-11-27T12:00:00")), false);
});

test("gece yarısını geçen aralık", () => {
  const h: OpeningHours = { fri: [["18:00", "02:00"]] };
  assert.equal(isOpenAt(h, at("2026-11-27T23:30:00")), true);
  assert.equal(isOpenAt(h, at("2026-11-28T01:30:00")), true); // cumadan taşan
  assert.equal(isOpenAt(h, at("2026-11-28T02:00:00")), false);
  assert.equal(isOpenAt(h, at("2026-11-27T01:30:00")), false); // perşembe gecesi tanımlı değil
});

test("zaman dilimi: UTC anı İstanbul saatine çevrilir", () => {
  const h: OpeningHours = { fri: [["09:00", "10:00"]] };
  assert.equal(isOpenAt(h, new Date("2026-11-27T06:30:00Z")), true); // 09:30 İstanbul
});

test("şema: biçim ve en fazla 3 aralık", () => {
  assert.equal(openingHoursSchema.safeParse({ mon: [["09:00", "22:00"]] }).success, true);
  assert.equal(openingHoursSchema.safeParse({ mon: [["9:00", "22:00"]] }).success, false);
  assert.equal(openingHoursSchema.safeParse({ mon: [["09:00", "25:00"]] }).success, false);
  const four = [["08:00", "09:00"], ["10:00", "11:00"], ["12:00", "13:00"], ["14:00", "15:00"]];
  assert.equal(openingHoursSchema.safeParse({ mon: four }).success, false);
  assert.equal(openingHoursSchema.safeParse({ xyz: [] }).success, false);
});
