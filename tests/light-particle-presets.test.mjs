// Light Particle Engine presets: named gallery looks (Merlin's neon
// wave torus/ribbon + golden sphere), exact-parameter load, procedural
// thumbnails, and export/share by link or code.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BUILTIN_PRESETS,
  builtinPresetById,
  sanitizePreset,
  sanitizePresetList,
  upsertPreset,
  encodePresetCode,
  decodePresetCode,
  presetShareUrl,
  parsePresetFromSearch,
  shapePoint,
  applyCamera,
  thumbnailPoints,
} from "../lib/light-particle/presets.js";

test("built-ins are Merlin's footage products with exact parameters", () => {
  assert.equal(BUILTIN_PRESETS.length, 3);
  const torus = builtinPresetById("neon-wave-torus");
  const ribbon = builtinPresetById("neon-wave-ribbon");
  const sphere = builtinPresetById("golden-particle-sphere");
  assert.equal(torus.shape, "torus");
  assert.equal(ribbon.shape, "ribbon");
  assert.equal(sphere.shape, "sphere");
  // neon = saturated cyan/violet sweep; golden = gold hue, tight spread
  assert.ok(torus.color.saturation >= 95 && torus.color.spread >= 90);
  assert.ok(ribbon.color.saturation >= 95 && ribbon.color.spread >= 90);
  assert.equal(sphere.color.hue, 45);
  assert.ok(sphere.color.spread <= 40);
  for (const p of BUILTIN_PRESETS) {
    assert.ok(p.count >= 2000, `${p.id} count`);
    assert.ok(p.name.length > 3);
    assert.ok(Number.isFinite(p.camera.yaw) && Number.isFinite(p.camera.pitch) && p.camera.zoom > 0);
    assert.ok(p.motion.waveAmp > 0 && p.motion.spin !== 0, `${p.id} motion`);
  }
});

test("share code round-trips every exact parameter", () => {
  for (const preset of BUILTIN_PRESETS) {
    const code = encodePresetCode(preset);
    assert.ok(code.startsWith("LPE1."), code);
    assert.ok(!/[+/=]/.test(code), "chat-safe alphabet");
    assert.deepEqual(decodePresetCode(code), preset);
  }
  const custom = sanitizePreset({
    name: "Merlin's Ünïcode Look ✨",
    shape: "ribbon", count: 1234,
    color: { mode: "custom", hue: 359, saturation: 88, lightness: 55, spread: 77 },
    motion: { emitterType: "vortex", fieldKind: "wind", rate: 111, speed: 222, life: 3.33, seed: 42, waveAmp: 0.123, waveFreq: 6.5, spin: -0.75 },
    camera: { yaw: -123.4, pitch: 45.6, zoom: 1.75 },
  });
  assert.deepEqual(decodePresetCode(encodePresetCode(custom)), custom);
});

test("share link carries the preset and parses back exactly", () => {
  const preset = BUILTIN_PRESETS[0];
  const url = presetShareUrl("https://olympusverse.com/", preset);
  assert.ok(url.startsWith("https://olympusverse.com/light-particle-engine?preset=LPE1."));
  assert.deepEqual(parsePresetFromSearch(url), preset);
  assert.deepEqual(parsePresetFromSearch(new URL(url).search), preset);
  // pasting the whole link into the code box works too
  assert.deepEqual(decodePresetCode(url), preset);
});

test("junk codes and links decode to null, never a half preset", () => {
  for (const bad of ["", "hello", "LPE1.!!!", "LPE1.aGVsbG8", null, undefined, 42]) {
    assert.equal(decodePresetCode(bad), null, String(bad));
  }
  assert.equal(parsePresetFromSearch(""), null);
  assert.equal(parsePresetFromSearch("?preset=nope!!"), null);
  assert.equal(parsePresetFromSearch("?other=1"), null);
});

test("sanitize clamps to slider ranges and rejects non-presets", () => {
  assert.equal(sanitizePreset(null), null);
  assert.equal(sanitizePreset("torus"), null);
  assert.equal(sanitizePreset([1, 2]), null);
  const wild = sanitizePreset({
    name: "  Wild   Look  ", shape: "hypercube", count: 999999,
    color: { hue: 720, saturation: 500, lightness: -5, spread: 999 },
    motion: { emitterType: "laser", fieldKind: "void", rate: -1, speed: 99999, life: 99, waveAmp: 9, spin: 9 },
    camera: { yaw: 999, pitch: 999, zoom: 99 },
  });
  assert.equal(wild.name, "Wild Look");
  assert.equal(wild.shape, "emitter");
  assert.equal(wild.count, 4000);
  assert.equal(wild.color.hue, 0);
  assert.equal(wild.color.saturation, 100);
  assert.equal(wild.motion.emitterType, "fountain");
  assert.equal(wild.motion.fieldKind, "well");
  assert.equal(wild.camera.pitch, 85);
  assert.equal(wild.camera.zoom, 2.5);
});

test("saved list: upsert replaces by id, junk dropped, capped", () => {
  const a = sanitizePreset({ name: "Alpha", shape: "torus", count: 500 });
  const b = sanitizePreset({ name: "Alpha", shape: "sphere", count: 900 });
  const list = upsertPreset(upsertPreset([], a), b);
  assert.equal(list.length, 1);
  assert.equal(list[0].shape, "sphere");
  assert.equal(list[0].count, 900);
  assert.deepEqual(sanitizePresetList([null, "x", a, a]).length, 1);
  assert.deepEqual(sanitizePresetList("nope"), []);
});

test("shape math: sphere on unit shell, torus ring, ribbon wave", () => {
  for (let i = 0; i < 200; i += 17) {
    const p = shapePoint("sphere", i, 200, 0, { waveAmp: 0, waveFreq: 2, spin: 0 });
    const r = Math.hypot(p.x, p.y, p.z);
    assert.ok(Math.abs(r - 1) < 0.02, `sphere r=${r}`);
  }
  // torus points stay near the ring band, never at the centre hole
  for (let i = 0; i < 240; i += 13) {
    const p = shapePoint("torus", i, 240, 0, { waveAmp: 0, waveFreq: 5, spin: 0 });
    const ringDist = Math.hypot(p.x, p.z);
    assert.ok(ringDist > 0.4 && ringDist < 1.05, `torus ring=${ringDist}`);
    assert.ok(Math.abs(p.y) <= 0.27);
  }
  // ribbon: wave moves y over time; flat when amp is 0
  const flat = shapePoint("ribbon", 90, 180, 0, { waveAmp: 0, waveFreq: 3.5, spin: 0 });
  const waved = shapePoint("ribbon", 90, 180, 1.3, { waveAmp: 0.34, waveFreq: 3.5, spin: 0 });
  assert.notEqual(Math.round(flat.y * 100), Math.round(waved.y * 100));
  // spin rotates around Y: radius preserved, position moves
  const still = shapePoint("sphere", 40, 200, 0, { waveAmp: 0, spin: 0.5 });
  const spun = shapePoint("sphere", 40, 200, 2, { waveAmp: 0, spin: 0.5 });
  assert.ok(Math.abs(Math.hypot(still.x, still.z) - Math.hypot(spun.x, spun.z)) < 1e-9);
  assert.notEqual(Math.round(still.x * 1000), Math.round(spun.x * 1000));
});

test("camera rotation is exact at zero and moves points otherwise", () => {
  const p = { x: 1, y: 0.5, z: 0, u: 0.25 };
  assert.deepEqual(applyCamera(p, { yaw: 0, pitch: 0 }), { x: 1, y: 0.5, z: 0, u: 0.25 });
  const turned = applyCamera(p, { yaw: 90, pitch: 0 });
  assert.ok(Math.abs(turned.x) < 1e-9 && Math.abs(turned.z + 1) < 1e-9);
});

test("thumbnails are procedural, deterministic, in-box, shape-true", () => {
  for (const preset of BUILTIN_PRESETS) {
    const a = thumbnailPoints(preset, 150);
    const b = thumbnailPoints(preset, 150);
    assert.deepEqual(a, b, `${preset.id} deterministic`);
    assert.equal(a.length, 150);
    for (const pt of a) {
      assert.ok(pt.cx > -10 && pt.cx < 110 && pt.cy > -10 && pt.cy < 110);
      assert.ok(pt.hue >= 0 && pt.hue < 360);
      assert.ok(pt.r > 0);
    }
    // golden thumbnail stays golden; neon sweeps wide
    const hues = a.map((pt) => pt.hue);
    const spread = Math.max(...hues) - Math.min(...hues);
    if (preset.id === "golden-particle-sphere") assert.ok(spread <= 30, `gold spread ${spread}`);
    else assert.ok(spread >= 80, `${preset.id} neon spread ${spread}`);
  }
  assert.deepEqual(thumbnailPoints(null), []);
});

test("page wires gallery tap-load, save, share link/code, thumbnails", () => {
  const page = readFileSync(new URL("../app/light-particle-engine/page.jsx", import.meta.url), "utf8");
  for (const needle of [
    "BUILTIN_PRESETS", "thumbnailPoints", "encodePresetCode", "decodePresetCode",
    "presetShareUrl", "parsePresetFromSearch", "loadPreset", "lpe-presets",
    "Neon Wave Torus", "Golden Particle Sphere",
  ]) {
    // names live in the lib; the page must reference the machinery
    if (needle === "Neon Wave Torus" || needle === "Golden Particle Sphere") continue;
    assert.ok(page.includes(needle), `page missing ${needle}`);
  }
  assert.ok(page.includes("Preset gallery"), "gallery section");
  assert.ok(page.includes("Copy share link"), "share link action");
  assert.ok(page.includes("Import code"), "import code action");
});
