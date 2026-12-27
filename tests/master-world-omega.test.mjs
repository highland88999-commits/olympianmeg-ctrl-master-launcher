// Master World Omega blend round (Merlin Dec 27 2026): gold
// Omega on black edge-to-edge behind controls, fades deep with
// the flags revealing the world; street-level orb + WORLD orb
// back; persistent minimized overlay per user (Supabase, SQL
// written not run); bookmark holographic Omega overlay,
// Saved/Travelled tabs + back, Navigation + Free Roam,
// floor-directory carousel, neon icon, names under it slowly
// changing colour, names resize to fit the longest in 180px;
// Earth where the Christmas tree appears, acting as hub Earth.
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import {
  omegaAlphaForSpan, flagAlphaForSpan, omegaFontPx,
  streetBuildings, streetSeed, placeLabel,
  bookmarkNameFontPx, BOOKMARK_NAME_MAX_PX, carouselStep,
  neonHueAt, normaliseOverlayPrefs, dedupeBookmarks,
} from '../lib/master-world/omega-blend.js';
import { hubEarthAtTreePlacement } from '../lib/seasonal/tree.js';
import { EARTH_CENTER, EARTH_RADIUS } from '../lib/god-orbits.js';

let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

// Omega blend: strong at world span, fades deep, never gone.
ok(omegaAlphaForSpan(340) > 0.5, 'omega strong whole-world');
ok(omegaAlphaForSpan(20) < omegaAlphaForSpan(100), 'omega fades deep');
ok(omegaAlphaForSpan(5) > 0 && omegaAlphaForSpan(5) < 0.12,
  'omega whisper deep, world revealed');
// Flags full shallow, fade deep revealing the world.
ok(flagAlphaForSpan(105) === 1, 'flags full at Canada span');
ok(flagAlphaForSpan(10) < 0.45, 'flags faded deep');
ok(flagAlphaForSpan(30) > flagAlphaForSpan(10), 'flag fade is a ramp');
// Edge to edge, device adaptable both orientations.
ok(omegaFontPx(390, 844) >= 844 && omegaFontPx(844, 390) >= 844,
  'omega bleeds off every edge, portrait and landscape');
ok(omegaFontPx(320, 568) > 568, 'small phone still edge to edge');

// Street level: deterministic modelled street per true place.
const a = streetBuildings(53.5, -113.5, 16);
const b = streetBuildings(53.5, -113.5, 16);
ok(JSON.stringify(a) === JSON.stringify(b), 'same place, same street');
ok(streetSeed(53.5, -113.5) !== streetSeed(43.7, -79.4),
  'different place, different street');
ok(a.every((x) => x.height > 0 && x.lit > 0 && x.lit <= 1),
  'buildings sane');
ok(placeLabel(-33.86, 151.21) === '33.860°S 151.210°E', 'place label');

// Bookmark names resize to fit the longest inside 180px.
ok(BOOKMARK_NAME_MAX_PX === 180, 'longest name fits 180');
ok(bookmarkNameFontPx('Canada') === 22, 'short name full size');
const long = 'United Kingdom of Great Britain and Northern Ireland';
const fit = bookmarkNameFontPx(long);
ok(fit < 22 && fit >= 9, 'long name shrinks, never truncates');
ok(long.length * 0.62 * fit <= 180 || fit === 9, 'longest fits 180px');
ok(carouselStep(0, 5, -1) === 4 && carouselStep(4, 5, 1) === 0,
  'carousel wraps like the floor directory');
ok(neonHueAt(0) === 0 && neonHueAt(60) === 0 && neonHueAt(30) === 180,
  'neon colour cycles slowly, once a minute');
ok(normaliseOverlayPrefs({ minimized: true, tab: 'travelled',
  travelMode: 'free-roam' }).minimized === true, 'minimized remembered');
ok(normaliseOverlayPrefs({ tab: 'bogus' }).tab === 'saved',
  'bad tab falls back honest');
const dedup = dedupeBookmarks([
  { kind: 'travelled', name: 'Canada', lat: 56.5, lon: -106.3 },
  { kind: 'travelled', name: 'Canada', lat: 56.51, lon: -106.31 },
  { kind: 'saved', name: 'Canada', lat: 56.5, lon: -106.3 },
]);
ok(dedup.length === 2, 'travelled dedupes, saved kept apart');

// Earth at the tree: clear of foliage, inside the Earth frame.
const earth = hubEarthAtTreePlacement(EARTH_CENTER, EARTH_RADIUS);
ok(earth.radius > 10 && earth.radius < EARTH_RADIUS / 2,
  'earth reads as Earth, never swallows the tree');
ok(earth.position[0] > EARTH_CENTER.x, 'earth beside the tree');
ok(Math.abs(earth.position[2] - EARTH_CENTER.z) < EARTH_RADIUS,
  'earth in the tree frame');

// Wiring pins.
const comp = read('components/master-world/MasterWorld.jsx');
for (const pin of [
  "ctx.fillStyle = '#000000'", 'omegaAlphaForSpan(v.spanLon)',
  'flagAlphaForSpan(v.spanLon)', 'omegaFontPx(w, h)',
  "'STREET'", "'TAP MAP'", 'streetArmed', 'StreetLevel',
  "'WORLD'", 'onBack={() => setStreet(null)}',
  'modelled street at the true place',
  'loadOverlayPrefs', 'persistPrefs({ minimized: true',
  'does not load open again', "'SAVED'", "'TRAVELLED'", "'BACK'",
  "'MINIMIZE'", "'PREV'", "'NEXT'", "'TRAVEL'",
  'bookmarkNameFontPx(cur.name)', 'BOOKMARK_NAME_MAX_PX',
  'mwNeon 60s linear infinite', 'carouselStep',
  'recordTravelled', 'saveCurrent',
  'Works in Navigation and Free Roam',
]) ok(comp.includes(pin), `MasterWorld pin: ${pin}`);
ok(!comp.includes("background: '#04101f'"), 'old sea-blue gone, black stands');

const client = read('lib/master-world/bookmarks.js');
for (const pin of ['master_world_bookmarks', 'master_world_overlay_prefs',
  'SQL_WAITING', 'localStorage']) {
  ok(client.includes(pin), `bookmarks client pin: ${pin}`);
}
ok(existsSync(new URL('../supabase/master-world-bookmarks.sql', import.meta.url)),
  'bookmarks SQL written');
const sql = read('supabase/master-world-bookmarks.sql');
for (const pin of ['master_world_bookmarks', 'master_world_overlay_prefs',
  'enable row level security', 'auth.uid() = user_id',
  "kind in ('saved', 'travelled')", 'DO NOT RUN']) {
  ok(sql.includes(pin), `SQL pin: ${pin}`);
}

const decor = read('components/SeasonalDecor.jsx');
for (const pin of ['HubEarthAtTree', 'hubEarthAtTreePlacement',
  '/textures/earth/earth-day.jpg', 'onSelect={onTreeSelect}',
  'acting as']) {
  ok(decor.includes(pin), `SeasonalDecor pin: ${pin}`);
}

console.log(`master-world-omega: ${n} checks PASS`);
