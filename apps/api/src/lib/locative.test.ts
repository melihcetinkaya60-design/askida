import { test } from "node:test";
import assert from "node:assert/strict";
import { locativeTr } from "@askida/shared";

test("bulunma eki: ünlü ve ünsüz uyumu", () => {
  assert.equal(locativeTr("Fatih"), "Fatih'te");
  assert.equal(locativeTr("Beyoğlu"), "Beyoğlu'da");
  assert.equal(locativeTr("Kadıköy"), "Kadıköy'de");
  assert.equal(locativeTr("Beşiktaş"), "Beşiktaş'ta");
});
