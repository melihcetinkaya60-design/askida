import { test } from "node:test";
import assert from "node:assert/strict";
import { computeResponseScore } from "./response-score.js";

test("ayırma yoksa null", () => assert.equal(computeResponseScore(0, 0), null));
test("USED / (USED + EXPIRED), 0-100", () => {
  assert.equal(computeResponseScore(11, 1), 92);
  assert.equal(computeResponseScore(5, 0), 100);
  assert.equal(computeResponseScore(0, 4), 0);
  assert.equal(computeResponseScore(1, 2), 33);
});
