// tests/soccer-fix-round.test.mjs — Soccer Round fix round (Nov 30, 2026):
// the 4 blocking defects the headless probe found. Pure + node-testable;
// the headless re-probe (probe-soccer-fix.mjs) is the visual proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawJerseyFront, drawJerseyBack } from '../lib/sports/hockey-player-look.js';
import {
  SCOREBOARD_CENTER_Y, SCOREBOARD_TOP_Y, SCOREBOARD_BOTTOM_Y,
  SCOREBOARD_TRIM_Y, SCOREBOARD_CABLE_Y, scoreboardOpacity,
} from '../lib/sports/soccer-scoreboard.js';
import {
  omegaLabelOpacity, OMEGA_LABEL_FADE_PX, omegaPillScale,
  omegaBannerPos, omegaBannerAngle, OMEGA_BANNER_COUNT, OMEGA_BANNER_R,
  OMEGA_APRON_BRIGHTEN,
  OMEGA_STAND_FILL_COLOR, OMEGA_STAND_FILL_INTENSITY,
  OMEGA_STAND_FILL_POS, OMEGA_STAND_FILL_TARGET,
} from '../lib/sports/omega.js';
import { crowdMaps, brightCrowdMaps } from '../lib/sports/cgi.js';

// Recording 2d stub: fillText captures the font in force at the call,
// arc captures the chest-art circle, fillRect captures the stripes.
function stubCtx() {
  const calls = [];
  const grad = { addColorStop() {} };
  return {
    calls,
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: '', textBaseline: '',
    fillRect(x, y, w, h) { calls.push(['fillRect', x, y, w, h, this.fillStyle]); },
    fillText(t, x, y) { calls.push(['fillText', String(t), x, y, this.fillStyle, this.font]); },
    arc(x, y, r) { calls.push(['arc', x, y, r]); },
    beginPath() {}, moveTo() {}, lineTo() {}, fill() {}, stroke() {}, save() {}, restore() {},
    translate() {}, scale() {}, closePath() {},
    createLinearGradient() { return grad; },
  };
}
const fontPx = (font) => Number(/(\d+)px/.exec(font)?.[1]);

// ---------- Fix 1: front number reads on the chest ----------
test('fix1 front number: bigger + higher, clear of the art and the hem', () => {
  const ctx = stubCtx();
  drawJerseyFront(ctx, 512, 512, { teamColor: '#2563eb', number: 9, designName: 'Test Hoodie' });
  const texts = ctx.calls.filter((c) => c[0] === 'fillText');
  const num = texts.find((c) => c[1] === '9');
  assert.ok(num, 'roster number drawn on the chest');
  // Centred at 0.74 of the face (was 0.78, nearly on the hem).
  assert.ok(Math.abs(num[3] - 512 * 0.74) < 2, `number y ${num[3]} (want ~${512 * 0.74})`);
  // Font 0.34 of the face (was 0.26) — near the back number's presence.
  const px = fontPx(num[5]);
  assert.ok(Math.abs(px - 512 * 0.34) < 2, `number font ${px}px (want ~${Math.round(512 * 0.34)})`);
  // Chest art: centre 0.36, radius 0.20 of the face (was 0.42 / 0.22).
  const art = ctx.calls.find((c) => c[0] === 'arc');
  assert.ok(art, 'monogram circle drawn');
  assert.ok(Math.abs(art[2] - 512 * 0.36) < 2, `art centre y ${art[2]}`);
  assert.ok(Math.abs(art[3] - 512 * 0.20) < 2, `art radius ${art[3]}`);
  // No overlap: the number's top clears the art's bottom, and its
  // bottom clears the hem stripe (0.93). Cap height ≈ 0.7 × font.
  const numTop = num[3] - 0.35 * px;
  const numBottom = num[3] + 0.35 * px;
  assert.ok(numTop > art[2] + art[3], `number top ${numTop.toFixed(0)} clears art bottom ${(art[2] + art[3]).toFixed(0)}`);
  assert.ok(numBottom < 512 * 0.93, `number bottom ${numBottom.toFixed(0)} clears hem stripe ${512 * 0.93}`);
  // Monogram still drawn until the design image lands.
  assert.ok(texts.some((c) => c[1] === 'TH'), 'monogram initials still drawn');
});

test('fix1 back number unchanged: big, centred, pre-mirrored', () => {
  const ctx = stubCtx();
  drawJerseyBack(ctx, 256, 256, { teamColor: '#2563eb', number: 9 });
  const num = ctx.calls.filter((c) => c[0] === 'fillText').find((c) => c[1] === '9');
  assert.ok(num, 'number on the back');
  assert.ok(Math.abs(num[3] - 256 * 0.52) < 2, `back number y ${num[3]}`);
  assert.ok(Math.abs(fontPx(num[5]) - 256 * 0.42) < 2, `back number font ${fontPx(num[5])}px`);
});

// ---------- Fix 2: scoreboard hang + header fade ----------
test('fix2 scoreboard hangs lower: centre 3.4, top 5.4, trim + cables follow', () => {
  assert.equal(SCOREBOARD_CENTER_Y, 3.4);
  assert.equal(SCOREBOARD_TOP_Y, 5.4);
  assert.equal(SCOREBOARD_BOTTOM_Y, 1.4);
  assert.equal(SCOREBOARD_TRIM_Y, 5.45);
  assert.equal(SCOREBOARD_CABLE_Y, 7.9);
  // 8x4 m board: half-height 2 m each way from the centre.
  assert.ok(Math.abs((SCOREBOARD_TOP_Y - SCOREBOARD_CENTER_Y) - 2) < 1e-9, 'top = centre + 2');
  assert.ok(Math.abs((SCOREBOARD_CENTER_Y - SCOREBOARD_BOTTOM_Y) - 2) < 1e-9, 'bottom = centre - 2');
  // Trim sits just above the top edge; the 5 m cables hang from the top.
  assert.ok(SCOREBOARD_TRIM_Y > SCOREBOARD_TOP_Y, 'trim above the top edge');
  assert.equal(SCOREBOARD_CABLE_Y - 2.5, SCOREBOARD_TOP_Y, 'cable bottom = top edge');
  assert.equal(SCOREBOARD_CABLE_Y + 2.5, 10.4, 'cable top');
});

test('fix2 scoreboardOpacity: 0 at/above the header, 1 below it + margin', () => {
  assert.equal(scoreboardOpacity(58), 0, 'top on the header bottom');
  assert.equal(scoreboardOpacity(40), 0, 'top inside the header');
  assert.equal(scoreboardOpacity(66), 1, 'top below header + margin');
  assert.equal(scoreboardOpacity(200), 1, 'top well below');
  assert.equal(scoreboardOpacity(62), 0.5, 'halfway through the fade');
  assert.equal(scoreboardOpacity(60), 0.25);
  assert.equal(scoreboardOpacity(64), 0.75);
  // Monotonic across the fade band.
  let prev = -1;
  for (let y = 58; y <= 66; y += 1) {
    const o = scoreboardOpacity(y);
    assert.ok(o >= prev, `opacity rises: ${y} -> ${o}`);
    prev = o;
  }
  // A bad input defaults to fully opaque (never hide the board by mistake).
  assert.equal(scoreboardOpacity(NaN), 1);
});

// ---------- Fix 3: Tennis pill header fade ----------
test('fix3 omegaLabelOpacity: fades across the header band, smoothstepped', () => {
  assert.equal(OMEGA_LABEL_FADE_PX, 24);
  assert.equal(omegaLabelOpacity(58, 58), 0, 'top on the header bottom');
  assert.equal(omegaLabelOpacity(30, 58), 0, 'top inside the header');
  assert.equal(omegaLabelOpacity(82, 58), 1, 'top a full fade below the header');
  assert.equal(omegaLabelOpacity(200, 58), 1, 'top well below');
  assert.equal(omegaLabelOpacity(70, 58), 0.5, 'halfway = smoothstep(0.5)');
  assert.ok(Math.abs(omegaLabelOpacity(64, 58) - 0.15625) < 1e-9, 'smoothstep(0.25)');
  assert.ok(Math.abs(omegaLabelOpacity(76, 58) - 0.84375) < 1e-9, 'smoothstep(0.75)');
  // Follows a different header bottom (e.g. a 320 px phone).
  assert.equal(omegaLabelOpacity(48, 48), 0);
  assert.equal(omegaLabelOpacity(72, 48), 1);
  assert.equal(omegaLabelOpacity(60, 48), 0.5);
  // Monotonic.
  let prev = -1;
  for (let y = 58; y <= 82; y += 2) {
    const o = omegaLabelOpacity(y, 58);
    assert.ok(o >= prev, `opacity rises: ${y} -> ${o}`);
    prev = o;
  }
});

test('fix3 omegaPillScale unchanged: full size at >=9 m, floor 0.22', () => {
  assert.equal(omegaPillScale(9), 1);
  assert.equal(omegaPillScale(18), 1);
  assert.equal(omegaPillScale(4.5), 0.5);
  assert.equal(omegaPillScale(0), 0.22);
});

// ---------- Fix 4a: no banner on the walking line ----------
test('fix4a banner ring: half-step offset, no pole on the path axis', () => {
  assert.equal(OMEGA_BANNER_COUNT, 8);
  assert.equal(OMEGA_BANNER_R, 33);
  const pos = [];
  for (let i = 0; i < OMEGA_BANNER_COUNT; i++) {
    assert.ok(Math.abs(omegaBannerAngle(i) - ((i + 0.5) / 8) * Math.PI * 2) < 1e-9, `angle ${i} offset by half a step`);
    const p = omegaBannerPos(i);
    assert.ok(Math.abs(Math.hypot(p.x, p.z) - 33) < 1e-9, `banner ${i} on r 33`);
    pos.push(p);
  }
  // South-side banners (z > 0, the ones near the path) stay well off the
  // axis: the path is |x| <= 3.5, the nearest banners sit at |x| ~12.6.
  const south = pos.filter((p) => p.z > 0);
  assert.ok(south.length > 0, 'south banners exist');
  const minOff = Math.min(...south.map((p) => Math.abs(p.x)));
  assert.ok(minOff > 8, `nearest south banner ${minOff.toFixed(1)} m off the axis`);
  assert.ok(Math.abs(minOff - 33 * Math.sin(Math.PI / 8)) < 0.5, 'nearest = 33*sin(22.5°) ≈ 12.6');
  // Nobody stands at the old dead-centre spot (0, 33).
  assert.ok(pos.every((p) => Math.hypot(p.x - 0, p.z - 33) > 5), 'no banner within 5 m of (0, 33)');
});

// ---------- Fix 4b: stands + apron brightening (v2) ----------
// v1 used a 3.5x colour multiplier on the stands; the re-probe measured
// the band only ~2.5x brighter (11, 18, 35) — still a void. v2 replaces
// the multiplier with a brighter speckle (brightCrowdMaps) + a warm
// south fill light: the texture carries the brightness, the light
// carries the illumination the stands' outer faces were missing.
test('fix4b bright speckle + south fill lift the void to readable crowd', () => {
  assert.ok(OMEGA_APRON_BRIGHTEN > 1 && OMEGA_APRON_BRIGHTEN <= 5, `apron brighten ${OMEGA_APRON_BRIGHTEN}`);
  const texMean = (maps) => {
    const data = maps.map.image.data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
    return sum / (data.length / 4);
  };
  // The shared crowd texture stays near-black by design (mean < 60).
  const dark = texMean(crowdMaps(0xc0d));
  assert.ok(dark < 60, `crowd texture is dark by design (mean ${dark.toFixed(1)})`);
  // The complex's bright speckle is ~5x the shared one and lands in the
  // visible range (mean 100–160) — reads as a crowd, not blown out.
  const bright = texMean(brightCrowdMaps(0xc0d));
  assert.ok(bright > 100 && bright < 160, `bright crowd mean ${bright.toFixed(1)}`);
  assert.ok(bright > dark * 4, `bright speckle ${bright.toFixed(1)} vs dark ${dark.toFixed(1)}`);
  // The south fill light: warm lava glow, modest intensity, from the
  // south and above, aimed at the island.
  assert.strictEqual(OMEGA_STAND_FILL_COLOR, 0xffa040);
  assert.ok(OMEGA_STAND_FILL_INTENSITY > 0 && OMEGA_STAND_FILL_INTENSITY <= 1, `fill intensity ${OMEGA_STAND_FILL_INTENSITY}`);
  assert.deepStrictEqual([...OMEGA_STAND_FILL_POS], [0, 20, 60]);
  assert.deepStrictEqual([...OMEGA_STAND_FILL_TARGET], [0, 2, 0]);
  assert.ok(OMEGA_STAND_FILL_POS[2] > 0, 'fill light sits south of the island');
});
