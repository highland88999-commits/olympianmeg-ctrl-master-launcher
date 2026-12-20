import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WAKE_AHEAD_M,
  AMBIENT_FLOOR,
  lineBrightness,
  barrierBrightness,
  hazardPulse,
  snowGlow,
  coatingSheen,
} from "../lib/lit-roads/model.js";
import { LIT_ROADS_WRAPS } from "../lib/lit-roads/wraps.js";

test("sensor wake: full ahead, ambient beyond wake, trail behind", () => {
  assert.equal(lineBrightness(0), 1);
  assert.equal(lineBrightness(WAKE_AHEAD_M * 0.4), 1);
  assert.equal(lineBrightness(WAKE_AHEAD_M + 20), AMBIENT_FLOOR);
  assert.ok(lineBrightness(-10) < 1 && lineBrightness(-10) > AMBIENT_FLOOR);
  assert.equal(lineBrightness(-100), AMBIENT_FLOOR);
  assert.ok(lineBrightness(50) < lineBrightness(40));
});

test("barriers wake with the road lines", () => {
  assert.equal(barrierBrightness(10), lineBrightness(10));
  assert.equal(barrierBrightness(200), AMBIENT_FLOOR);
});

test("snow dims core but spreads halo — line reads through snow", () => {
  const clear = snowGlow(1, 0);
  const snowy = snowGlow(1, 0.75);
  assert.ok(snowy.core < clear.core);
  assert.ok(snowy.halo > clear.halo);
  assert.ok(snowy.core > 0.4, "still readable through snow");
});

test("hazard pulse and coating sheen stay in range", () => {
  for (let t = 0; t < 5; t += 0.37) {
    const p = hazardPulse(t);
    assert.ok(p >= 0 && p <= 1);
  }
  assert.ok(coatingSheen(1) > coatingSheen(0));
});

test("wrap registry: 10 round-4 rows, unique planned paths", () => {
  assert.equal(LIT_ROADS_WRAPS.length, 10);
  const paths = new Set(LIT_ROADS_WRAPS.map((w) => w.planned_path));
  assert.equal(paths.size, 10);
  for (const w of LIT_ROADS_WRAPS) assert.ok(w.prompt && !/text/i.test(w.id));
});
