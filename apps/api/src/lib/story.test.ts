import { test } from "node:test";
import assert from "node:assert/strict";
import { dayPartLabel, storyText } from "./story.js";

// Europe/Istanbul = UTC+3 (sabit, yaz saati yok).
const at = (iso: string) => new Date(`${iso}+03:00`);
const NOW = at("2026-11-27T14:00:00");

test("gün dilimi: aynı gün", () => {
  assert.equal(dayPartLabel(at("2026-11-27T05:00:00"), NOW), "bu sabah");
  assert.equal(dayPartLabel(at("2026-11-27T11:59:00"), NOW), "bu sabah");
  assert.equal(dayPartLabel(at("2026-11-27T12:00:00"), NOW), "bugün öğleden sonra");
  assert.equal(dayPartLabel(at("2026-11-27T17:00:00"), at("2026-11-27T20:00:00")), "bu akşam");
  assert.equal(dayPartLabel(at("2026-11-27T01:00:00"), NOW), "bu gece");
});

test("gün dilimi: dün ve daha eski", () => {
  assert.equal(dayPartLabel(at("2026-11-26T09:00:00"), NOW), "dün sabah");
  assert.equal(dayPartLabel(at("2026-11-26T18:30:00"), NOW), "dün akşam");
  assert.equal(dayPartLabel(at("2026-11-26T23:00:00"), NOW), "dün gece");
  assert.equal(dayPartLabel(at("2026-11-24T09:00:00"), NOW), "3 gün önce");
});

test("hikâye metni: ilçe eki ve kategori", () => {
  assert.equal(storyText("bu sabah", "Fatih", "FOOD"), "Bu sabah Fatih'te biri sıcak bir porsiyon aldı.");
  assert.equal(storyText("dün akşam", "Beyoğlu", "CLOTHING"), "Dün akşam Beyoğlu'da biri ihtiyacı olan bir giyim ürününe kavuştu.");
});
