// tests/blade-runner-environment.test.mjs — BLADE RUNNER environment round
// (Merlin, Dec 6, 2026: "enhance the environment").
// Density, light, life and detail on top of the first paint — 2049 =
// empty cathedral, not empty void. The sparse feel stays; what is
// there reads: brighter neon with flicker, a second holo per city,
// milling crowd with glowing umbrellas, blimps over every city,
// market stalls where people live, and a wreck-strewn wasteland.
// Run: node --test tests/blade-runner-environment.test.mjs (repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CITIES,
  CROWD_PER_CITY,
  RUIN_COUNT,
  RUIN_TYPES,
  RUIN_TYPE_TABLE,
  cityByKey,
  makeCrowd,
  makeRuins,
  makeWorld,
  secondTallestBuilding,
  tallestBuilding,
} from '../lib/blade-runner/world.js';

const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const worldSrc = readFileSync('lib/blade-runner/world.js', 'utf8');

// --- second holo: a second-tallest tower per city ---------------------------

test('every city has a distinct second-tallest tower for the second holo', () => {
  const world = makeWorld();
  for (const city of world.cities) {
    const t = city.tallest;
    const s = city.secondTallest;
    assert.ok(t && s, `${city.key}: tallest + second-tallest exist`);
    assert.notEqual(s.id, t.id, `${city.key}: second holo is a different tower`);
    assert.ok(s.h < t.h, `${city.key}: second is shorter than tallest`);
    assert.ok(s.h >= 120, `${city.key}: second tower still reads tall (${s.h} m)`);
    assert.equal(secondTallestBuilding(city.buildings).id, s.id, 'gen matches helper');
  }
  // Pure helper: two buildings only.
  assert.equal(secondTallestBuilding([{ h: 50 }, { h: 90 }]).h, 50);
  assert.equal(secondTallestBuilding([{ h: 90 }]), null);
  assert.equal(secondTallestBuilding([]), null);
});

// --- neon: vertical sign columns + flicker, per-city temperature -----------

test('vertical sign columns and flicker live in the scene', () => {
  assert.ok(sceneSrc.includes('vSignsRef'), 'vertical-sign instanced mesh');
  assert.ok(sceneSrc.includes('vSigns'), 'vertical-sign list');
  assert.ok(sceneSrc.includes('planeGeometry args={[1.6, 13]}'), 'tall narrow sign columns');
  assert.ok(sceneSrc.includes('multiplyScalar(0.25)'), 'flicker drops tubes to a quarter');
  assert.ok(sceneSrc.includes('flickerFrameRef'), 'flicker is throttled, not per-frame');
  // The flicker reuses the city's own neon — one temperature per city.
  assert.ok(sceneSrc.includes('_c.set(vSigns[i].neon)'), 'flicker keeps the city temperature');
});

// --- windows + puddles: more light on the street ----------------------------

test('more lit windows, warmer in gold/orange cities, more puddles', () => {
  assert.ok(sceneSrc.includes('3 + Math.floor(Math.random() * 4)'), '3–6 lit windows per building');
  assert.ok(sceneSrc.includes("city.temp === 'teal' ? 0.45 : 0.75"), 'warm-window bias follows temperature');
  assert.ok(sceneSrc.includes('for (let i = 0; i < 44; i++)'), '44 puddles per city');
  assert.ok(sceneSrc.includes('opacity={0.18}'), 'puddle reflections read stronger');
});

// --- holos: two per city, second on its own phase ---------------------------

test('two holos per city: hero + smaller text holo, own flicker phase', () => {
  for (const c of CITIES) {
    assert.ok(c.holo2, `${c.key}: second holo label`);
    assert.notEqual(c.holo2, c.holoLabel, `${c.key}: second label differs`);
  }
  assert.ok(sceneSrc.includes("holoTexture(city.holo2, city.holo, 'text')"), 'text-variant second holo');
  assert.ok(sceneSrc.includes('planeGeometry args={[22, 33]}'), 'second holo is smaller');
  assert.ok(sceneSrc.includes('secondTallest'), 'second holo hangs on the second-tallest tower');
  assert.ok(sceneSrc.includes('tex2.offset.y'), 'second holo scrolls on its own phase');
  assert.ok(sceneSrc.includes('mat2Ref'), 'second holo has its own material');
  assert.ok(sceneSrc.includes("variant = 'face'"), 'face + text holo variants');
  // The scroll actually moves: holo textures repeat-wrap.
  assert.ok(sceneSrc.includes('tex.wrapT = THREE.RepeatWrapping'), 'holo texture repeats so offset scrolls');
});

// --- crowd: denser, milling, glowing umbrellas ------------------------------

test('crowd is denser, mills slowly, and a few umbrellas glow', () => {
  assert.equal(CROWD_PER_CITY, 80);
  for (const city of CITIES) {
    const crowd = makeCrowd(city);
    assert.equal(crowd.length, 80);
    const umbrellas = crowd.filter((p) => p.umbrella).length;
    assert.ok(umbrellas >= 40 && umbrellas <= 70, `${city.key}: most carry umbrellas (${umbrellas})`);
    for (const p of crowd) {
      assert.ok(p.shade >= 0.08 && p.shade <= 0.2, 'silhouettes dark but not crushed');
    }
  }
  assert.ok(sceneSrc.includes('wander'), 'milling drift data');
  assert.ok(sceneSrc.includes('Math.cos(a) * w.r'), 'figures circle their spot');
  assert.ok(sceneSrc.includes("Math.random() < 0.15 ? city.neon"), 'a few umbrellas glow in city neon');
});

// --- sky: blimp over every city, three searchlights -------------------------

test('a blimp drifts over every city, not just Teal City', () => {
  assert.ok(sceneSrc.includes('<Blimp city={city} reduced={reduced} />'), 'blimp mounted per city');
  assert.ok(!sceneSrc.includes('<Blimp city={tealCity}'), 'no more Teal-only blimp');
  assert.ok(sceneSrc.includes('blimpScreenTexture(city.holo)'), 'blimp screen follows city temperature');
  assert.ok(sceneSrc.includes('[[-120, 60], [120, -60], [0, 150]]'), 'three searchlight beams per city');
});

// --- street markets: where people live, never in abandoned Orange ----------

test('market stalls reach Gold City but stay out of abandoned Orange', () => {
  assert.equal(cityByKey('teal-city').market, true);
  assert.equal(cityByKey('gold-city').market, true);
  assert.equal(cityByKey('orange-city').market, false, 'Orange is abandoned dust — no market');
  assert.ok(sceneSrc.includes('world.cities.filter((c) => c.market && activeCityKeys.includes(c.key))'), 'stalls gated on the market flag AND the render cutoff');
  assert.ok(!sceneSrc.includes('<MarketStalls city={tealCity}'), 'no more Teal-only stalls');
});

// --- wasteland: more wrecks, ash dunes, scrap, rubble — still visual-only --

test('wasteland is wreck-strewn: more ruins, ash dunes, scrap, rubble', () => {
  assert.equal(RUIN_COUNT, 96);
  assert.ok(RUIN_TYPES.includes('ash-dune'), 'ash-dune type');
  assert.ok(RUIN_TYPES.includes('scrap-pile'), 'scrap-pile type');
  assert.ok(RUIN_TYPE_TABLE.length > RUIN_TYPES.length, 'weighted wreck table');
  const ruins = makeRuins();
  assert.equal(ruins.length, 96);
  assert.deepEqual(makeRuins(), ruins, 'deterministic per seed');
  const byType = {};
  for (const r of ruins) byType[r.type] = (byType[r.type] || 0) + 1;
  assert.ok(byType['ash-dune'] >= 8, `ash dunes present (${byType['ash-dune'] || 0})`);
  assert.ok(byType['dead-refinery'] >= 8, `dead refineries present (${byType['dead-refinery'] || 0})`);
  assert.ok(byType['scrap-pile'] >= 4, `scrap piles present (${byType['scrap-pile'] || 0})`);
  for (const r of ruins) {
    assert.ok(RUIN_TYPES.includes(r.type), `known wreck type: ${r.type}`);
    if (r.type === 'ash-dune') {
      assert.ok(r.h <= 6 && r.w >= 20, 'ash dunes are wide and low');
    }
    assert.ok(!['creature', 'settlement'].includes(r.type), 'visual-only wrecks: no creatures, no settlements');
  }
  // Rubble scatter around every wreck, one instanced mesh.
  assert.ok(sceneSrc.includes('rubbleRef'), 'rubble instanced mesh');
  assert.ok(sceneSrc.includes('r.w * (0.6 + Math.random() * 0.9)'), 'rubble rings each wreck');
  // The wrecks wear Merlin's ruin photos now (flat wrappable
  // surfaces), not flat colours — the ash-dune pale is in the
  // texture, not a colour ternary.
  assert.ok(sceneSrc.includes('ruinTextureForIndex'), 'ruins wear the ruin-photo registry');
  assert.ok(sceneSrc.includes('ruinMats'), 'one material per ruin object');
  assert.ok(!sceneSrc.includes("r.type === 'ash-dune' ? '#6b5a44'"), 'no flat-colour wreck ternary left');
});

// --- steam: more vents ------------------------------------------------------

test('more steam vents over the streets', () => {
  assert.ok(sceneSrc.includes('for (let i = 0; i < 10; i++)'), '10 steam vents per city');
  assert.ok(sceneSrc.includes('planeGeometry args={[7, 10]}'), 'bigger steam plumes');
});

// --- the world still holds together ----------------------------------------

test('environment round keeps the world deterministic and black-free', () => {
  const a = makeWorld();
  const b = makeWorld();
  assert.deepEqual(a, b);
  for (const city of a.cities) {
    assert.ok(city.crowd.length === CROWD_PER_CITY, 'crowd rides with the world');
    assert.ok(city.secondTallest, 'second holo tower rides with the world');
  }
  assert.equal(a.ruins.length, RUIN_COUNT);
  for (const [name, src] of [['world3d.js', sceneSrc], ['world.js', worldSrc]]) {
    assert.ok(!src.includes('#000000'), `${name}: no #000000`);
    assert.ok(!src.includes('0x000000'), `${name}: no 0x000000`);
  }
  // Tallest helper unchanged by the second-tallest addition.
  for (const city of a.cities) {
    assert.equal(tallestBuilding(city.buildings).id, city.tallest.id);
  }
});
