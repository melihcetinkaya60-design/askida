import { test } from "node:test";
import assert from "node:assert/strict";
import { isDemoEnabled } from "./demo-guard.js";
import { enableDemoClock, getDemoOffsetMinutes, now, setDemoOffsetMinutes } from "./clock.js";

test("demo uçları yalnızca DEMO_MODE açık ve production dışında etkin (aksi halde 404)", () => {
  assert.equal(isDemoEnabled({ demoMode: true, nodeEnv: "development" }), true);
  assert.equal(isDemoEnabled({ demoMode: true, nodeEnv: "test" }), true);
  assert.equal(isDemoEnabled({ demoMode: false, nodeEnv: "development" }), false);
  assert.equal(isDemoEnabled({ demoMode: true, nodeEnv: "production" }), false);
  assert.equal(isDemoEnabled({ demoMode: false, nodeEnv: "production" }), false);
});

test("merkezi saat: ofset yalnızca demo etkinken uygulanır", () => {
  enableDemoClock(false);
  assert.equal(setDemoOffsetMinutes(60), 0);
  assert.ok(Math.abs(now().getTime() - Date.now()) < 1000);

  enableDemoClock(true);
  assert.equal(setDemoOffsetMinutes(60), 60);
  assert.equal(getDemoOffsetMinutes(), 60);
  assert.ok(Math.abs(now().getTime() - Date.now() - 3_600_000) < 1000);
  assert.equal(setDemoOffsetMinutes(0), 0);

  setDemoOffsetMinutes(30);
  enableDemoClock(false); // kapanınca ofset sıfırlanır
  assert.equal(getDemoOffsetMinutes(), 0);
});
