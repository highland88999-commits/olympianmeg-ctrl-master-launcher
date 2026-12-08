// tests/jupiter1-glow-collect.test.mjs
// JUPITER 1 — GLOW + COLLECT-ALL PARITY + RESOURCE-SWAP (Dec 8, 2026).
// The Mars 2 glow concept (border wraps glowing + scrolling), the
// collect-all function (same as Mars 2), and the resource-swap
// (trade, same as Mars 2). Run from the repo root:
//   node --test tests/jupiter1-glow-collect.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  JUPITER1_PLOTS,
  TRADE_RATE_IN, TRADE_RATE_OUT, tradeMaterials,
  collectAllBuildings, collectBuilding,
  buildHeliumMine, tickBuildings, emptyBuildState, buildingOnPlot,
} from '../lib/jupiter1/build-mode.js';
import {
  JUPITER1_GLOW_AREAS, JUPITER1_GLOW_SURFACES, JUPITER1_GLOW_GRAPHICS,
  glowGraphicFor, glowTexturePath, registeredGlowSlots,
  GLOW_SCROLL_RATE, GLOW_SCROLL_RING, glowScrollOffset,
  GLOW_EMISSIVE, glowEmissiveIntensity, glowRepeatFor,
} from '../lib/jupiter1/glow.js';

const T0 = 1_700_000_000_000;
const MIN = 60_000;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

describe('jupiter-1 glow registry — one wrap slot per area × surface', () => {
  it('has all four areas and all five surfaces', () => {
    assert.deepEqual([...JUPITER1_GLOW_AREAS], [
      'great-red-spot', 'europa-approach', 'ganymede-approach', 'io-approach',
    ]);
    assert.deepEqual([...JUPITER1_GLOW_SURFACES], [
      'rig-border', 'plot-ring', 'station-ring', 'crew-ring', 'depot-ring',
    ]);
    for (const areaId of JUPITER1_GLOW_AREAS) {
      for (const surface of JUPITER1_GLOW_SURFACES) {
        assert.ok(areaId in JUPITER1_GLOW_GRAPHICS, `${areaId} in registry`);
        assert.ok(surface in JUPITER1_GLOW_GRAPHICS[areaId], `${surface} in ${areaId}`);
      }
    }
  });

  it("every slot carries the graphics round's real catalog texture", () => {
    // The graphics round delivered all 36 wraps (live head 3131c274),
    // so all 20 glow slots are registered — none null.
    const slots = registeredGlowSlots();
    assert.equal(slots.length, 20);
    assert.equal(glowGraphicFor('great-red-spot', 'station-ring').textureId, 'jupiter1-station-ring-great-red-spot');
    assert.equal(glowGraphicFor('europa-approach', 'station-ring').textureId, 'jupiter1-station-ring-europa-approach');
    assert.equal(glowGraphicFor('great-red-spot', 'plot-ring').textureId, 'jupiter1-plot-ring-great-red-spot');
    assert.equal(glowGraphicFor('io-approach', 'plot-ring').textureId, 'jupiter1-plot-ring-io-approach');
    assert.equal(glowGraphicFor('great-red-spot', 'rig-border').textureId, 'jupiter1-rig-border-great-red-spot');
    assert.equal(glowGraphicFor('ganymede-approach', 'rig-border').textureId, 'jupiter1-rig-border-ganymede-approach');
    // Crew and depot rings are shared across every deck / depot.
    assert.equal(glowGraphicFor('europa-approach', 'crew-ring').textureId, 'jupiter1-crewdeck-ring');
    assert.equal(glowGraphicFor('io-approach', 'depot-ring').textureId, 'jupiter1-depot-ring');
    // The path is a real texture URL for every slot.
    for (const areaId of JUPITER1_GLOW_AREAS) {
      for (const surface of JUPITER1_GLOW_SURFACES) {
        const p = glowTexturePath(areaId, surface);
        assert.ok(typeof p === 'string' && p.length > 0, `${areaId}/${surface} has a path`);
        assert.ok(p.includes(glowGraphicFor(areaId, surface).textureId), `${areaId}/${surface} path names its texture`);
      }
    }
  });

  it('unknown area or surface resolves to null, never throws', () => {
    assert.equal(glowGraphicFor('no-such-area', 'rig-border'), null);
    assert.equal(glowGraphicFor('great-red-spot', 'no-such-surface'), null);
    assert.equal(glowTexturePath('no-such-area', 'rig-border'), null);
  });
});

describe('jupiter-1 glow motion — the Hermes spiral, same rate as Mars 2', () => {
  it('scrolls at 0.02 offset units/s around the ring', () => {
    assert.equal(GLOW_SCROLL_RATE, 0.02);
    assert.deepEqual({ ...GLOW_SCROLL_RING }, { x: -0.02, y: 0 });
    assert.equal(glowScrollOffset(0, 1), -0.02);
    assert.equal(glowScrollOffset(0.5, 2.5), 0.45);
    assert.equal(glowScrollOffset(0, 0), 0);
    assert.equal(glowScrollOffset(0, -1), 0);
    assert.equal(glowScrollOffset(NaN, 1), -0.02); // bad offset is 0, scroll still advances
  });

  it('glows at a constant 0.85 — Jupiter 1 is always dusk, no day/night cycle', () => {
    assert.equal(GLOW_EMISSIVE, 0.85);
    assert.equal(glowEmissiveIntensity(), 0.85);
  });

  it('repeats one tile per metre of band, like Mars 2 borders', () => {
    assert.deepEqual(glowRepeatFor(1), { x: 1, y: 1 });
    assert.deepEqual(glowRepeatFor(33), { x: 33, y: 1 });
    assert.deepEqual(glowRepeatFor(88), { x: 88, y: 1 });
    assert.deepEqual(glowRepeatFor(0), { x: 1, y: 1 });
    assert.deepEqual(glowRepeatFor(NaN), { x: 1, y: 1 });
  });
});

describe('jupiter-1 collect-all — same as Mars 2, one tap empties every rig', () => {
  it('refuses when nothing is stored, and per-mine collect still works after', () => {
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    st = buildHeliumMine(st, JUPITER1_PLOTS, 'helium-europa-approach-1', {}, T0).state;
    assert.equal(collectAllBuildings(st).ok, false, 'nothing accrued yet');
    st = tickBuildings(st, T0 + 10 * MIN); // both rigs: 20 helium each
    const all = collectAllBuildings(st);
    assert.equal(all.ok, true);
    assert.deepEqual(all.yields, [{ id: 'helium', qty: 40 }]);
    assert.equal(all.collected.length, 2);
    assert.equal(collectAllBuildings(all.state).ok, false, 'emptied — nothing left');
    // Per-mine collect still works after a collect-all.
    st = tickBuildings(all.state, T0 + 15 * MIN); // both rigs: 10 each again
    const mineId = buildingOnPlot(st, 'helium-great-red-spot-1').id;
    const one = collectBuilding(st, mineId);
    assert.equal(one.ok, true);
    assert.deepEqual(one.yields, [{ id: 'helium', qty: 10 }]);
    assert.equal(buildingOnPlot(one.state, 'helium-europa-approach-1').accrued, 10);
    const rest = collectAllBuildings(one.state);
    assert.equal(rest.ok, true);
    assert.deepEqual(rest.yields, [{ id: 'helium', qty: 10 }]);
    assert.equal(rest.collected.length, 1);
  });

  it('collect-all moves stored helium only — never past caps, never created', () => {
    let st = buildHeliumMine(emptyBuildState(), JUPITER1_PLOTS, 'helium-great-red-spot-1', {}, T0).state;
    st = tickBuildings(st, T0 + 60 * MIN); // T1 2/min, cap 60 — fills to the cap
    const r = collectAllBuildings(st);
    assert.equal(r.ok, true);
    assert.deepEqual(r.yields, [{ id: 'helium', qty: 60 }]);
    assert.equal(buildingOnPlot(r.state, 'helium-great-red-spot-1').accrued, 0);
  });
});

describe('jupiter-1 trade — 3 of one resource into 1 of another (mirror of Mars 2)', () => {
  it('converts at 3 → 1 and touches only the two materials', () => {
    assert.equal(TRADE_RATE_IN, 3);
    assert.equal(TRADE_RATE_OUT, 1);
    const before = { 'iron-ore': 10, silicon: 5, 'titanium-ore': 7, 'water-ice': 3 };
    const res = tradeMaterials(before, 'iron-ore', 'silicon', 2);
    assert.equal(res.ok, true);
    assert.deepEqual(res.wallet, { 'iron-ore': 4, silicon: 7, 'titanium-ore': 7, 'water-ice': 3 });
    assert.deepEqual(res.spent, { id: 'iron-ore', qty: 6 });
    assert.deepEqual(res.gained, { id: 'silicon', qty: 2 });
  });

  it('refuses same-material, unknown, zero and unaffordable trades', () => {
    const w = { 'iron-ore': 5, silicon: 5, 'titanium-ore': 5, 'water-ice': 5 };
    assert.equal(tradeMaterials(w, 'iron-ore', 'iron-ore', 1).ok, false);
    assert.equal(tradeMaterials(w, 'iron-ore', 'gold', 1).ok, false);
    assert.equal(tradeMaterials(w, 'gold', 'silicon', 1).ok, false);
    assert.equal(tradeMaterials(w, 'iron-ore', 'silicon', 0).ok, false);
    assert.equal(tradeMaterials(w, 'iron-ore', 'silicon', 2).ok, false); // needs 6, has 5
    // A refused trade leaves the wallet exactly as it was.
    assert.deepEqual(tradeMaterials(w, 'iron-ore', 'silicon', 2).wallet, w);
  });
});

describe('jupiter-1 top bar — clear of the FULL orb + panel, and fades', () => {
  const pageSrc = read('app/jupiter-1/page.jsx');
  const panelSrc = read('components/jupiter1/Jupiter1BuildPanel.jsx');

  it('the info bar right margin clears the FULL orb', () => {
    // FULL orb: top:12, right:12, size 56 -> its left edge sits at
    // right:68. Title right:84 -> 16 px clear, viewport-independent.
    assert.match(pageSrc, /left: 140, right: 84/);
    assert.match(pageSrc, /top: 12, right: 12, zIndex: 7/);
  });

  it('the build panel sits below the info bar; the HUB orb is untouched', () => {
    // Panel + collapsed pill at top:116; the bar ends ~y=106 at
    // modern widths, so 10 px clear.
    assert.match(panelSrc, /top: 116, right: 84/);
    assert.match(pageSrc, /bottom: 150/);
    assert.match(pageSrc, /ariaLabel="Back to the hub"/);
  });

  it('the info bar fades 7 s after load (standing 7-second rule)', () => {
    // Jupiter 1 has no fade timing of its own — the 7 s rule from
    // Blade Runner (fade at 7000 ms, shared 600 ms transition).
    assert.match(pageSrc, /const \[infoHidden, setInfoHidden\] = useState\(false\)/);
    assert.match(pageSrc, /setTimeout\(\(\) => setInfoHidden\(true\), 7000\)/);
    assert.match(pageSrc, /REALM_INFO_FADE_MS/);
  });

  it('tapping the bar hides it; tapping where it was brings it back', () => {
    // Bar: click -> hide, opacity 0 + pointer-events none.
    assert.match(pageSrc, /aria-label="Hide info bar"/);
    assert.match(pageSrc, /onClick=\{\(\) => setInfoHidden\(true\)\}/);
    assert.match(pageSrc, /opacity: infoHidden \? 0 : 1/);
    // Restore target: the bar's own geometry, only while hidden.
    assert.match(pageSrc, /aria-label="Show info bar"/);
    assert.match(pageSrc, /onClick=\{\(\) => setInfoHidden\(false\)\}/);
    assert.match(pageSrc, /\{infoHidden && \(/);
    assert.match(pageSrc, /top: 12, left: 140, right: 84, height: 104/);
  });

  it('the cross-link orbs survive the merge and the column clears the up-thrust orb', () => {
    // The cross-link round (c33caf00) added MARS 2 + PORT above
    // BUILD in the same bottom-right column; this round keeps them
    // verbatim and keeps the column at bottom:150 (not the
    // cross-link bottom:96). The up-thrust ▲/▼ column in the scene
    // is bottom:16 with two 56 px buttons + 10 gap = 122 px tall,
    // so its top sits at viewport-138; bottom:150 clears it by
    // 12 px, while bottom:96 let HUB sit on top of ▲ (42 px).
    const sceneSrc = read('components/jupiter1/Jupiter1Scene.jsx');
    assert.match(pageSrc, /router\.push\('\/mars-2'\)/);
    assert.match(pageSrc, /router\.push\('\/\?to=venus-port'\)/);
    assert.match(pageSrc, /right: 12, bottom: 150/);
    assert.match(sceneSrc, /right: 16, bottom: 16/);
  });

  it('a restored bar stays until clicked again (no second timer)', () => {
    // Exactly one 7 s timer in the page, in a mount-only effect —
    // a restored bar does NOT fade again on its own.
    const timers = pageSrc.match(/setTimeout\(\(\) => setInfoHidden\(true\), 7000\)/g) || [];
    assert.equal(timers.length, 1);
  });
});
