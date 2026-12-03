// tests/greeting-globes.test.mjs — Greeting Globes (Merlin, Dec 2, 2026).
// Run: node tests/greeting-globes.test.mjs (from the repo root).
// Pure modules only (lib/greeting-globes/*) + source audits for the
// world/page/routes: no browser, no live database, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CATEGORIES, CATEGORY_KEYS, isValidCategory, hallTitle,
  isCareCategory, isSympathyCategory, songDefaultFor, songWarningFor,
  sceneKitFor, menuBackdropFor,
  LIGHTNING_COUNTS, LIGHTNING_INTENSITIES, isValidLightningCount,
  isValidLightningIntensity, lightningMeterFor,
} from '../lib/greeting-globes/categories.js';
import {
  CANYON_WRAPS, CANYON_WRAP_IDS, wrapById, isValidWrap, wrapLightAnim,
  wrapForCategoryIndex,
} from '../lib/greeting-globes/canyon-wraps.js';
import {
  GREETING_FLOOR_PADS, FLOOR_PAD_R, FLOOR_PAD_RING,
  greetingFloorPadByKey, isOnGreetingFloorPad, greetingFloorPadAt,
  createGreetingFloorPadGuard, greetingFloorPadGuardShouldFire,
} from '../lib/greeting-globes/floor-pads.js';
import {
  GREETING_HALLS, HALL_RING_R,
  hallForCategory, canyonLength, shouldExtendCanyon, extendedCanyonLength,
  globePositions, shelfSpans, emptyGlobeKeys, hostedEntriesFor,
  greetingGlobeShareParam, findGreetingGlobeTarget,
  EMPTY_GLOBES_PER_HALL, wallCenterlines,
  minAdjacentWallClearance, minLandingClearance, minTitleBandClearance,
  titleFontSize,
} from '../lib/greeting-globes/halls.js';
import {
  GREETING_PRICE_CENTS, GREETING_PRICE_LABEL, GREETING_BUCKET,
  isOwnGreetingMediaPath, newShareToken, isValidShareToken,
  greetingGlobeFromRow, validateGlobeCreate, validateGlobeCustomize,
} from '../lib/greeting-globes/server.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// --- categories: all 28 launch (Merlin, Dec 2 ~18:13) --------------------
test('all 28 categories launch — 22 happy + 6 care', () => {
  assert.equal(CATEGORIES.length, 28);
  assert.equal(CATEGORY_KEYS.length, 28);
  assert.equal(new Set(CATEGORY_KEYS).size, 28);
  for (const c of CATEGORIES) {
    assert.ok(c.key && c.label && c.scene && c.palette && c.fall && c.menuBackdrop);
    assert.equal(c.variants.length, 2, `${c.key} ships two designs (launch scope)`);
  }
});

test('the care categories are the six sad ones', () => {
  const care = CATEGORIES.filter((c) => c.care === true).map((c) => c.key);
  assert.deepEqual(care, ['get-well', 'encouragement', 'miss-you', 'apology', 'sympathy', 'pet-sympathy']);
  assert.ok(isCareCategory('sympathy'));
  assert.ok(!isCareCategory('birthday'));
  assert.ok(isSympathyCategory('sympathy'));
  assert.ok(isSympathyCategory('pet-sympathy'));
  assert.ok(!isSympathyCategory('get-well'));
});

test('sympathy globes ship silent; happy globes may carry a song', () => {
  assert.equal(songDefaultFor('sympathy'), 'silent');
  assert.equal(songDefaultFor('pet-sympathy'), 'silent');
  assert.equal(songDefaultFor('birthday'), 'optional');
  assert.ok(songWarningFor('sympathy').includes('ships silent'));
  assert.ok(songWarningFor('get-well').includes('gentle'));
  assert.equal(songWarningFor('christmas'), null);
});

test('sceneKitFor: variant changes accent + density, never the scene', () => {
  const a = sceneKitFor('birthday', 0);
  const b = sceneKitFor('birthday', 1);
  assert.equal(a.scene, b.scene);
  assert.equal(a.key, 'birthday');
  assert.notEqual(a.accent, b.accent);
  assert.equal(a.variant, 0);
  assert.equal(b.variant, 1);
  assert.equal(sceneKitFor('no-such-category'), null);
  assert.equal(sceneKitFor('sympathy', 0).fall, 'rain', 'the condolences globe rains instead of snowing');
  assert.equal(sceneKitFor('sympathy', 0).scene, 'lady');
  assert.ok(menuBackdropFor('christmas').startsWith('linear-gradient'));
  assert.ok(menuBackdropFor('sympathy').includes('#1a2530'), 'a sympathy menu sits against a quiet, muted backdrop');
  assert.equal(hallTitle('birthday'), 'BIRTHDAY');
  assert.ok(isValidCategory('hanukkah'));
  assert.ok(!isValidCategory('peanuts'), 'no licensed art');
});

// --- condolences lightning controls ---------------------------------------
test('lightning: 0/1/2/3 strikes + soft/strong/fierce intensity meter', () => {
  assert.deepEqual(LIGHTNING_COUNTS, [0, 1, 2, 3]);
  assert.ok(isValidLightningCount(0) && isValidLightningCount(3));
  assert.ok(!isValidLightningCount(4) && !isValidLightningCount(-1));
  assert.ok(isValidLightningIntensity('soft') && isValidLightningIntensity('fierce'));
  assert.ok(!isValidLightningIntensity('nuclear'));
  assert.equal(lightningMeterFor('soft'), 33);
  assert.equal(lightningMeterFor('strong'), 66);
  assert.equal(lightningMeterFor('fierce'), 100);
  assert.deepEqual(Object.keys(LIGHTNING_INTENSITIES), ['soft', 'strong', 'fierce']);
});

// --- canyon wraps: NEW wraps, not reuses ----------------------------------
test('five new canyon wraps, each with its inspiration + animated light', () => {
  assert.equal(CANYON_WRAPS.length, 5);
  assert.equal(new Set(CANYON_WRAP_IDS).size, 5);
  for (const w of CANYON_WRAPS) {
    assert.ok(w.inspiration, `${w.id} names its inspiration rock`);
    assert.ok(['scroll-down', 'shimmer', 'pulse'].includes(w.lightAnim.anim), `${w.id} light animates`);
    assert.ok(w.lightAnim.speed > 0);
    assert.ok(isValidWrap(w.id));
    assert.deepEqual(wrapLightAnim(w.id), w.lightAnim);
  }
  assert.equal(wrapById('no-such-wrap'), null);
  // The 28 halls cycle the five wraps — neighbouring halls never wear the same rock.
  for (let i = 0; i < 28; i++) {
    assert.notEqual(wrapForCategoryIndex(i), wrapForCategoryIndex(i + 1));
  }
  assert.equal(wrapForCategoryIndex(0), 'greeting-blue-rock');
  assert.equal(wrapForCategoryIndex(5), 'greeting-blue-rock');
});

// --- floor pads: Hub / Krampus / Fortress ---------------------------------
test('three centre floor pads, 120° apart on the ring', () => {
  assert.equal(GREETING_FLOOR_PADS.length, 3);
  assert.deepEqual(GREETING_FLOOR_PADS.map((p) => p.key), ['hub', 'krampus', 'fortress']);
  assert.deepEqual(GREETING_FLOOR_PADS.map((p) => p.route), ['/', '/krampus', '/fortress-of-solitude']);
  for (const p of GREETING_FLOOR_PADS) {
    assert.equal(p.r, FLOOR_PAD_R);
    assert.ok(Math.abs(Math.hypot(p.x, p.z) - FLOOR_PAD_RING) < 1e-9, `${p.key} sits on the ring`);
  }
  assert.equal(greetingFloorPadByKey('hub').name, 'Hub');
  assert.equal(greetingFloorPadByKey('nope'), null);
  assert.ok(isOnGreetingFloorPad(0, -5, GREETING_FLOOR_PADS[0]));
  assert.ok(!isOnGreetingFloorPad(0, 18, GREETING_FLOOR_PADS[0]));
  assert.equal(greetingFloorPadAt(0, -5).key, 'hub');
  assert.equal(greetingFloorPadAt(0, 18), null);
});

test('the floor-pad guard fires once per entry, then re-arms', () => {
  const guard = createGreetingFloorPadGuard();
  assert.equal(greetingFloorPadGuardShouldFire(guard, 0, -5, 2000).key, 'hub');
  assert.equal(greetingFloorPadGuardShouldFire(guard, 0, -5, 2100), null, 'still standing on it: silent');
  assert.equal(greetingFloorPadGuardShouldFire(guard, 0, 18, 3000), null, 'stepped off: silent');
  assert.equal(greetingFloorPadGuardShouldFire(guard, 0, -5, 3100), null, 're-arm needs 1500 ms');
  assert.equal(greetingFloorPadGuardShouldFire(guard, 0, -5, 3600).key, 'hub');
});

// --- halls: 28 in a ring, endless canyons ----------------------------------
test('28 halls in a ring around the plaza, each with its own canyon', () => {
  assert.equal(GREETING_HALLS.length, 28);
  for (const hall of GREETING_HALLS) {
    assert.ok(Math.abs(Math.hypot(hall.originX, hall.originZ) - HALL_RING_R) < 1e-9);
    assert.equal(hall.endless, true, 'no hall ever gets an end wall');
    assert.ok(isValidWrap(hall.wrap));
    assert.equal(hallForCategory(hall.key).key, hall.key);
  }
  assert.equal(hallForCategory('nope'), null);
});

test('canyon length grows with hosted globes; growth triggers near the end', () => {
  assert.ok(canyonLength(0, 2) < canyonLength(10, 2));
  assert.ok(canyonLength(0, 2) > 0);
  assert.ok(shouldExtendCanyon(90, 100), 'within 30 m of the end: grow');
  assert.ok(!shouldExtendCanyon(50, 100));
  assert.equal(extendedCanyonLength(100), 120);
});

// 56 walls (Merlin, Dec 3 ~01:29): "If there are 28 halls, then there
// should be 56 walls." 2 wall runs per hall, each standing clear of its
// neighbours so they count as 56 — at the old ring radius (30 m) the
// facing wall faces overlapped by 1.00 m and the title bands by 3.67 m,
// and the nearest wall stood 12.0 m from the landing area. The launch
// length is the worst case: growth runs outward, where walls diverge.
test('56 walls: 2 per hall, clear of each other and of the landing area', () => {
  const length = canyonLength(0, EMPTY_GLOBES_PER_HALL);
  let runs = 0;
  for (const hall of GREETING_HALLS) {
    const lines = wallCenterlines(hall, length);
    assert.equal(lines.length, 2, `${hall.key} has 2 walls`);
    runs += lines.length;
  }
  assert.equal(runs, 56, '28 halls × 2 walls');
  const wallClear = minAdjacentWallClearance(length);
  assert.ok(wallClear >= 1, `facing wall faces clear by ${wallClear.toFixed(2)} m`);
  const bandClear = minTitleBandClearance();
  assert.ok(bandClear > 0, `title bands clear by ${bandClear.toFixed(2)} m`);
  const landingClear = minLandingClearance(0, 18, length);
  assert.ok(landingClear >= 30, `nearest wall ${landingClear.toFixed(1)} m from the landing area (0, 18)`);
});

// Hall titles: every occasion fits its band — no cutoff words
// (Merlin, Dec 3 ~01:41; Krampus title rule Dec 2 ~05:31). The shrink
// rule is pinned with stub measures; the real titles are pinned
// against the headless-canvas measurement (Dec 3: all 28 fit at 72 px
// in the real Georgia canvas, widest CONGRATULATIONS 733.4 px of 940).
// The 0.78 em/char model sits above the widest real title measured
// (HANUKKAH, 0.75 em/char), and 15 chars is the longest real label —
// a longer label fails here and forces a re-measure.
test('hall titles: every occasion fits its band, no cutoff words', () => {
  // The shrink rule: fits at 72 stays 72; exactly 940 fits; too wide
  // steps down 4 px at a time; the floor is 24, never below.
  assert.equal(titleFontSize(() => 100, 'X'), 72);
  assert.equal(titleFontSize(() => 940, 'X'), 72);
  assert.equal(titleFontSize((s) => (s > 40 ? 1200 : 900), 'X'), 40);
  assert.equal(titleFontSize(() => 5000, 'X'), 24);
  // Every real title fits at full size under the conservative model.
  assert.equal(CATEGORIES.length, 28);
  const georgia = (size, text) => text.length * size * 0.78;
  for (const c of CATEGORIES) {
    const title = c.label.toUpperCase();
    assert.ok(title.length <= 15, `${title} is ${title.length} chars (measured domain ≤ 15)`);
    assert.equal(titleFontSize(georgia, title), 72, `${title} fits at 72 px`);
  }
});

test('globe positions: hosted first, then two empty claimable globes', () => {
  const positions = globePositions('birthday', 3, 2);
  assert.equal(positions.length, 5);
  assert.equal(positions.filter((p) => p.empty).length, 2);
  assert.equal(positions.filter((p) => !p.empty).length, 3);
  assert.deepEqual(emptyGlobeKeys('birthday'), ['empty:birthday:0', 'empty:birthday:1']);
  assert.deepEqual(emptyGlobeKeys('nope'), []);
  assert.equal(positions[3].variant, 0, 'first empty globe is design 1');
  assert.equal(positions[4].variant, 1, 'second empty globe is design 2');
  assert.ok(shelfSpans('birthday', 3, 2).length >= 4, 'a shelf board per wall per level');
});

test('hosted entries: only paid + hosted globes in their hall', () => {
  const globes = [
    { category: 'birthday', hosted: true, paid: true },
    { category: 'birthday', hosted: true, paid: false },
    { category: 'birthday', hosted: false, paid: true },
    { category: 'christmas', hosted: true, paid: true },
  ];
  assert.equal(hostedEntriesFor('birthday', globes).length, 1);
  assert.deepEqual(hostedEntriesFor('birthday', null), []);
});

test('share links: token for a bought globe, empty key for an empty one', () => {
  assert.equal(greetingGlobeShareParam({ shareToken: 'AbC123456789012345678' }), 'AbC123456789012345678');
  assert.equal(greetingGlobeShareParam({ key: 'empty:birthday:0' }), 'empty:birthday:0');
  assert.equal(greetingGlobeShareParam(null), null);
  const targets = [{ shareToken: 'tok12345678901234', key: 'globe:1' }, { key: 'empty:birthday:0' }];
  assert.equal(findGreetingGlobeTarget(targets, 'tok12345678901234').key, 'globe:1');
  assert.equal(findGreetingGlobeTarget(targets, 'empty:birthday:0').key, 'empty:birthday:0');
  assert.equal(findGreetingGlobeTarget(targets, 'nope'), null);
});

// --- server: $1.00, share tokens, validation -------------------------------
test('price is $1.00 flat, in the greeting-globes bucket', () => {
  assert.equal(GREETING_PRICE_CENTS, 100);
  assert.equal(GREETING_PRICE_LABEL, '$1.00');
  assert.equal(GREETING_BUCKET, 'greeting-globes');
});

test('share tokens are 24 URL-safe characters', () => {
  const token = newShareToken();
  assert.equal(token.length, 24);
  assert.ok(isValidShareToken(token));
  assert.ok(!isValidShareToken('short'));
  assert.ok(!isValidShareToken('has-dashes-in-it-123456'));
});

test('media paths must belong to the caller', () => {
  assert.ok(isOwnGreetingMediaPath('greeting-globes/user-1/video-abc.mp4', 'user-1'));
  assert.ok(!isOwnGreetingMediaPath('greeting-globes/user-2/video-abc.mp4', 'user-1'));
  assert.ok(!isOwnGreetingMediaPath('krampus-globes/user-1/video-abc.mp4', 'user-1'));
});

test('create validation: occasion + recipient + hosting choice', () => {
  const good = validateGlobeCreate({ category: 'birthday', recipientName: ' Maya ', variant: 1, hosted: true });
  assert.ok(good.ok);
  assert.equal(good.value.recipientName, 'Maya');
  assert.equal(good.value.variant, 1);
  assert.equal(good.value.hosted, true);
  assert.equal(good.value.hall, 'birthday');
  assert.ok(!validateGlobeCreate({ category: 'nope' }).ok);
  assert.ok(!validateGlobeCreate(null).ok);
});

test('customize validation: the note keeps the buyer’s exact characters', () => {
  const ok = validateGlobeCustomize({ noteText: 'Hapy  birthday!!  ', noteAlign: 'left', lightningCount: 2, lightningIntensity: 'fierce' }, 'u1');
  assert.ok(ok.ok);
  assert.equal(ok.patch.note_text, 'Hapy  birthday!!', 'trimmed + capped, never corrected');
  assert.equal(ok.patch.lightning_count, 2);
  assert.ok(!validateGlobeCustomize({ lightningCount: 5 }, 'u1').ok);
  assert.ok(!validateGlobeCustomize({ lightningIntensity: 'nuclear' }, 'u1').ok);
  assert.ok(!validateGlobeCustomize({ noteAlign: 'diagonal' }, 'u1').ok);
  const badMedia = validateGlobeCustomize({ videoPath: 'greeting-globes/other/video-x.mp4', videoUrl: 'https://x/video.mp4' }, 'u1');
  assert.ok(!badMedia.ok, 'a customize call can never point a globe at another user’s media');
  assert.ok(!validateGlobeCustomize({}, 'u1').ok, 'nothing to save');
});

test('row shape: hosted + paid + share token + condolences controls', () => {
  const globe = greetingGlobeFromRow({
    id: 'g1', buyer_id: 'u1', recipient_name: 'Maya', category: 'sympathy', variant: 0,
    hosted: true, hall: 'sympathy', paid_at: '2026-12-02T00:00:00Z', share_token: 'AbC123456789012345678',
    note_text: 'With love', note_align: 'center', note_font: 'krampus', note_size: 'm',
    note_bg: 'cream', note_bg_image_url: null, globe_bg: null, globe_bg_image_url: null,
    photo_url: null, video_url: null, song_url: null,
    lightning_count: 3, lightning_intensity: 'strong', created_at: '2026-12-02T00:00:00Z',
  });
  assert.equal(globe.paid, true);
  assert.equal(globe.shareToken, 'AbC123456789012345678');
  assert.equal(globe.custom.lightningCount, 3);
  assert.equal(globe.custom.lightningIntensity, 'strong');
  assert.equal(globe.custom.noteText, 'With love');
  assert.equal(greetingGlobeFromRow(null), null);
});

// --- Phase 0 SQL: staged, never run -----------------------------------------
test('Phase 0 SQL is staged with the three tables + bucket + RLS', () => {
  const sql = src('../supabase/greeting-globes.sql');
  assert.ok(sql.includes('STATUS: STAGED'), 'staged, not run');
  assert.ok(sql.includes('create table if not exists public.greeting_globes'));
  assert.ok(sql.includes('create table if not exists public.greeting_globe_shelf'));
  assert.ok(sql.includes('create table if not exists public.greeting_globe_reports'));
  assert.ok(sql.includes("'greeting-globes', 'greeting-globes', true"));
  assert.ok(sql.includes('price_cents = 100'), 'the $1.00 price is a column check, not a client claim');
  assert.ok(sql.includes('lightning_count'));
  assert.ok(sql.includes('share_token text unique'));
  assert.ok(sql.includes('no client ever writes to this bucket directly'));
});

// --- registration -----------------------------------------------------------
test('registration: ARTEMIS god menu + satellites registry + en keys', () => {
  const godMenus = src('../lib/god-menus.js');
  assert.ok(godMenus.includes("'greeting-globes'"), 'ARTEMIS claims greeting-globes');
  const sats = src('../lib/i18n/satellites.ts');
  assert.ok(sats.includes('{ key: "greeting-globes", route: "/greeting-globes", pos: "ARTEMIS", section: "SANCTUM", constellation: "ARTEMIS" }'));
  const en = JSON.parse(readFileSync(new URL('../lib/i18n/locales/en.json', import.meta.url), 'utf8'));
  assert.equal(en['sat.greeting-globes.title'], 'Greeting Globes');
  assert.ok(en['sat.greeting-globes.subtitle']);
});

// --- source audits: world, page, routes, customizer ------------------------
test('world builder: bright room, 28 halls, endless canyons, condolences rain', () => {
  const world = src('../components/greeting-globes/GreetingGlobesWorld.js');
  assert.ok(world.includes('buildGreetingGlobesWorld'));
  assert.ok(world.includes('buildSingleGreetingGlobe'), 'the friend’s single-globe view');
  assert.ok(world.includes('strikeLightning'));
  assert.ok(world.includes("kit.scene === 'lady'"), 'clouds + rain replace snow in the condolences globe');
  assert.ok(world.includes('MirroredRepeatWrapping') || world.includes('makeCanyonWrapTexture'));
  assert.ok(world.includes('extendCanyon'), 'canyons grow as the walker approaches the end');
  assert.ok(!world.includes('endWall'), 'no end-wall mesh is ever built');
});

test('page: world + single modes, pads, tap-to-enter, song once, parchment', () => {
  const page = src('../app/greeting-globes/page.jsx');
  assert.ok(page.includes("mode === 'single'"));
  assert.ok(page.includes('greetingFloorPadGuardShouldFire'));
  assert.ok(page.includes('openCreateCustomizer'));
  assert.ok(page.includes('triggerLightning'));
  assert.ok(page.includes('saveToShelf'));
  assert.ok(page.includes('Sign in or sign up to save this globe'));
  assert.ok(page.includes('GreetingGlobeCustomizer'));
  assert.ok(!page.includes('Instructional') && !page.includes('pop-up'), 'instructional pop-ups are a separate rollout, not folded in');
});

test('routes: checkout $1.00, webhook billable gate, shelf, report', () => {
  const checkout = src('../app/api/greeting-globes/checkout/route.js');
  assert.ok(checkout.includes("mode: 'payment'"));
  assert.ok(checkout.includes('GREETING_PRICE_CENTS'));
  assert.ok(checkout.includes("currency: 'cad'"));
  const webhook = src('../app/api/greeting-globes/webhook/route.js');
  assert.ok(webhook.includes('billableSessionOrNull'), 'only act when the money arrived');
  assert.ok(webhook.includes("meta.surface !== 'greeting-globes'"));
  assert.ok(webhook.includes('share_token: newShareToken()'));
  const shelf = src('../app/api/greeting-globes/shelf/route.js');
  assert.ok(shelf.includes('greeting_globe_shelf'));
  const report = src('../app/api/greeting-globes/globes/[id]/report/route.js');
  assert.ok(report.includes('greeting_globe_reports'));
  const spell = src('../app/api/greeting-globes/globe/spellcheck/route.js');
  assert.ok(spell.includes('AI unavailable') || spell.includes('not connected right now'));
});

test('customizer: orb menu in orb menu, sections by function, storm controls', () => {
  const customizer = src('../components/greeting-globes/GreetingGlobeCustomizer.jsx');
  assert.ok(customizer.includes('NOTE') && customizer.includes('LOOK') && customizer.includes('VIDEO'));
  assert.ok(customizer.includes('SONG') && customizer.includes('SHARE'));
  assert.ok(customizer.includes('STORM') && customizer.includes('LIGHTNING'));
  assert.ok(customizer.includes('menuBackdropFor'), 'menu backgrounds reflect the season/occasion');
  assert.ok(customizer.includes('Your own recording'), 'buyer recordings only at launch');
  assert.ok(customizer.includes('No lifted chart songs'));
  assert.ok(customizer.includes('SAVE — THEN PAY $1.00'));
});
