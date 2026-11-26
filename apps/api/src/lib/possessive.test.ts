import { test } from "node:test";
import assert from "node:assert/strict";
import { possessiveTr } from "@askida/shared";

test("sayıya iyelik eki: okunuşa göre", () => {
  const cases: [number, string][] = [
    [0, "0'ı"], [1, "1'i"], [2, "2'si"], [3, "3'ü"], [4, "4'ü"], [5, "5'i"], [6, "6'sı"], [7, "7'si"], [8, "8'i"], [9, "9'u"],
    [10, "10'u"], [20, "20'si"], [30, "30'u"], [40, "40'ı"], [50, "50'si"], [60, "60'ı"], [70, "70'i"], [80, "80'i"], [90, "90'ı"],
    [100, "100'ü"], [200, "200'ü"], [1000, "1000'i"], [1_000_000, "1000000'u"], [37, "37'si"], [1500, "1500'ü"], [42, "42'si"],
  ];
  for (const [n, want] of cases) assert.equal(possessiveTr(n), want);
});
