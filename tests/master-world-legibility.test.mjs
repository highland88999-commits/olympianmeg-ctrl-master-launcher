// Master World board legibility (Merlin Dec 28 2026, phone
// footage): region/country labels overlapped each other zoomed
// into Canada; continent orbs + bottom panel + FREE ROAM/SAVE
// clipped and overlapped panel text at phone portrait. Board
// legibility first: labels declutter by priority and stay
// readable, the bottom panel minimizes away and never covers
// the board or the orbs, decoration never covers the board,
// and country/region flag fills wear a transparent blue star
// wrap with the one actual flag visible beneath.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  declutterLabels, labelFontPx, masterWorldLayout,
  BLUE_STAR_WRAP, starPoints, starWrapCentres,
} from '../lib/master-world/legibility.js';
import { normaliseOverlayPrefs } from '../lib/master-world/omega-blend.js';
import { CANADA_PROVINCES } from '../lib/master-world/world.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');
const box = (c) => ({
  x0: c.x - c.width / 2, x1: c.x + c.width / 2,
  y0: c.y - c.height / 2, y1: c.y + c.height / 2,
});
const hits = (a, b) => a.x0 < b.x1 && b.x0 < a.x1
  && a.y0 < b.y1 && b.y0 < a.y1;

// --- Label declutter ---------------------------------------------
// Two names on the same spot: bigger priority keeps the centre,
// the other nudges clear instead of sitting on top of it.
const pair = declutterLabels([
  { id: 'small', text: 'P.E.I.', x: 200, y: 300, width: 44, height: 16, priority: 4 },
  { id: 'big', text: 'Nova Scotia', x: 200, y: 300, width: 80, height: 16, priority: 26 },
], { width: 390, height: 844 });
ok(pair.length === 2, 'colliding pair both survive by nudging');
ok(!hits(box(pair[0]), box(pair[1])), 'kept labels never overlap');
ok(pair[0].id === 'big' && pair[0].y === 300,
  'higher priority keeps its true centre');
// A name half off the screen edge is hidden, never clipped;
// the selected place clamps fully on screen instead.
const edge = declutterLabels([
  { id: 'far', text: 'Yukon', x: -220, y: 300, width: 44, height: 16, priority: 10 },
  { id: 'near', text: 'Yukon', x: 8, y: 380, width: 44, height: 16, priority: 9 },
  { id: 'sel', text: 'Yukon', x: 8, y: 500, width: 44, height: 16, priority: 1e9, clamp: true },
], { width: 390, height: 844 });
ok(!edge.some((c) => c.id === 'far'), 'far off-screen label hidden, never clipped');
ok(edge.some((c) => c.id === 'sel'), 'selected label kept at the edge');
ok(edge.every((c) => box(c).x0 >= 2 && box(c).x1 <= 388),
  'every kept label fully on screen');
// Labels never draw under header/search or the bottom panel.
const layout390 = masterWorldLayout(390, 844, {});
const under = declutterLabels([
  { id: 'top', text: 'Nunavut', x: 195, y: 90, width: 60, height: 16, priority: 5 },
  { id: 'bot', text: 'Ontario', x: 195, y: 800, width: 60, height: 16, priority: 5 },
  { id: 'mid', text: 'Quebec', x: 195, y: 440, width: 60, height: 16, priority: 5 },
], { width: 390, height: 844, obstacles: layout390.labelObstacles });
ok(under.length === 1 && under[0].id === 'mid',
  'labels clear header/search and bottom panel');
// Font: readable floor far out, grows gently deep in.
ok(labelFontPx(340) >= 9 && labelFontPx(105) === 11
  && labelFontPx(28) > labelFontPx(105) && labelFontPx(28) <= 14,
  'label font scales with zoom, readable floor');

// Canada at the default phone view (390x844, span 105): the
// real province centres/sizes that used to overlap. Most names
// now read clear; only the tightest Atlantic pair waits for
// zoom/selection, and nothing kept overlaps anything kept.
{
  const w = 390; const h = 844; const span = 105;
  const px = w / span; const py = px * 1.35;
  const font = labelFontPx(span, 11);
  const cands = CANADA_PROVINCES.map((p) => {
    const lats = p.outline.map((o) => o[0]);
    const lons = p.outline.map((o) => o[1]);
    const short = p.name.replace('British Columbia', 'B.C.')
      .replace('Prince Edward Island', 'P.E.I.')
      .replace('Newfoundland and Labrador', 'Nfld. & Lab.')
      .replace('Northwest Territories', 'N.W.T.')
      .replace('Saskatchewan', 'Sask.').replace('Manitoba', 'Man.');
    return {
      id: p.slug, text: short,
      x: w / 2 + ((Math.min(...lons) + Math.max(...lons)) / 2 + 97) * px,
      y: h / 2 - ((Math.min(...lats) + Math.max(...lats)) / 2 - 58) * py,
      width: short.length * font * 0.62 + 6, height: font + 5,
      priority: (p.bounds.lonMax - p.bounds.lonMin)
        * (p.bounds.latMax - p.bounds.latMin),
    };
  });
  const kept = declutterLabels(cands, {
    width: w, height: h, obstacles: layout390.labelObstacles,
  });
  ok(kept.length >= 11, `Canada default view keeps ${kept.length}/13 labels`);
  for (let i = 0; i < kept.length; i++) {
    for (let j = i + 1; j < kept.length; j++) {
      ok(!hits(box(kept[i]), box(kept[j])),
        `${kept[i].text} clear of ${kept[j].text}`);
    }
    const b = box(kept[i]);
    ok(b.x0 >= 2 && b.x1 <= w - 2 && b.y0 >= 2 && b.y1 <= h - 2,
      `${kept[i].text} fully on screen`);
  }
  // Selected P.E.I. always labels, even in the Atlantic crush.
  const sel = declutterLabels(cands.map((c) => (c.id === 'prince-edward-island'
    ? { ...c, priority: 1e9, clamp: true } : c)), {
    width: w, height: h, obstacles: layout390.labelObstacles,
  });
  ok(sel.some((c) => c.id === 'prince-edward-island'),
    'selected province always labelled');
}

// --- Layout: no control overlaps another at phone sizes ----------
for (const [w, h] of [[390, 844], [360, 740], [320, 568], [430, 932]]) {
  for (const panelMinimized of [false, true]) {
    const L = masterWorldLayout(w, h, { panelMinimized });
    const named = [
      ['search', L.search], ['panel', L.panel],
      ['continent column', L.continentColumn],
      ['right column', L.rightColumn], ['risk orb', L.risk],
    ];
    for (let i = 0; i < named.length; i++) {
      const [name, b] = named[i];
      ok(b.x0 >= 0 && b.x1 <= w && b.y0 >= 0 && b.y1 <= h,
        `${w}x${h} min=${panelMinimized} ${name} on screen`);
      for (let j = i + 1; j < named.length; j++) {
        ok(!hits(b, named[j][1]),
          `${w}x${h} min=${panelMinimized} ${name} clear of ${named[j][0]}`);
      }
    }
    // Orb columns end above the panel's tallest possible top.
    ok(L.continentColumn.y1 < L.panel.y0
      && L.rightColumn.y1 < L.panel.y0,
    `${w}x${h} min=${panelMinimized} columns above panel`);
    ok(L.panelMaxH <= 190, 'panel height capped, text scrolls inside');
  }
}
// Minimized panel is one small corner row, board clear.
ok(layout390.panel.x1 - layout390.panel.x0 === 366, 'open panel spans phone');
const min390 = masterWorldLayout(390, 844, { panelMinimized: true });
ok(min390.panel.x1 <= 60 && min390.columnBottom < layout390.columnBottom,
  'minimized panel folds to INFO orb, columns drop clear');
// Panel-minimized choice is remembered in overlay prefs.
ok(normaliseOverlayPrefs({ panelMinimized: true }).panelMinimized === true
  && normaliseOverlayPrefs(null).panelMinimized === false,
  'panel minimized remembered, defaults open');

// --- Transparent blue star wrap -----------------------------------
// Translucent wash + stars: flag beneath stays visible.
ok(/rgba\(37,99,235,0\.\d+\)/.test(BLUE_STAR_WRAP.wash)
  && parseFloat(BLUE_STAR_WRAP.wash.split(',')[3]) <= 0.2,
  'blue wash transparent, flag visible beneath');
ok(parseFloat(BLUE_STAR_WRAP.star.split(',')[3]) <= 0.6,
  'stars translucent, never cover the flag');
const pts = starPoints(50, 50, 7);
ok(pts.length === 10 && pts.every(([x, y]) => Math.hypot(x - 50, y - 50) <= 7.01),
  'five-pointed star polygon inside its radius');
ok(starWrapCentres({ x0: 0, y0: 0, x1: 20, y1: 90 }).length === 0,
  'tiny shape gets wash only, no star clutter');
const big = starWrapCentres({ x0: 0, y0: 0, x1: 900, y1: 700 });
ok(big.length > 40 && big.length <= BLUE_STAR_WRAP.maxStars,
  'big shape wears a capped star field');
ok(big.every(([x, y]) => x > 0 && x < 900 && y > 0 && y < 700),
  'star centres inside the shape bbox (clipped to shape in canvas)');

// --- Wiring pins ---------------------------------------------------
const comp = read('components/master-world/MasterWorld.jsx');
for (const pin of [
  'declutterLabels', 'labelFontPx(v.spanLon', 'masterWorldLayout',
  'BLUE_STAR_WRAP.wash', 'starWrapCentres', 'starPoints',
  'transparent blue star wrap', 'flag visible beneath',
  "orb('MINIMIZE', false, () => togglePanel(true), 44)",
  "orb('INFO', false, () => togglePanel(false), 48)",
  'panelMinimized', 'layout.panelMaxH', 'layout.columnBottom',
  "orb('SAVE', false, saveCurrent, layout.rightOrb)",
  'layout.modeOrb', 'layout.continentOrb', 'layout.riskOrb',
  'searching', 'overflowY: \'auto\'',
]) ok(comp.includes(pin), `MasterWorld pin: ${pin}`);
// The old fixed offsets that let the panel grow under the orbs.
ok(!comp.includes('bottom: 96'), 'fixed bottom:96 orb columns gone');
ok(!comp.includes("padding: '14px 84px 8px'"), 'header side-squeeze gone');
// SAVE lives in the right column, not squeezed inside the panel.
ok(comp.split("orb('SAVE'").length - 1 === 1, 'one SAVE orb, in the column');

console.log(`master-world-legibility: ${n} checks PASS`);
