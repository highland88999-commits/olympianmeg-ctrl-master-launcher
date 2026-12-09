// tests/hub-solar-glider-placement.test.mjs
// Headless tests for the hub solar-sail glider's orb slots (Merlin,
// Nov 27, 2026): SUMMON sits just above the baseball SWING orb, same
// right column; DISMOUNT takes SUMMON's exact slot while riding; the
// variant picker sits above SUMMON. Nothing overlaps at 320 px or
// 390 px wide.
// Run: node --test tests/hub-solar-glider-placement.test.mjs (from the repo root).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// Live layout (app/page.jsx, all offsets include
// env(safe-area-inset-*)): SWING 56×56 at right 18, bottom 80;
// FLIGHT AXIS pill bottom-centre at bottom 18, ~48 tall, tops out ~66.
const SWING = { right: 18, bottom: 80, size: 56 };
const PILL_TOP = 66;

describe('glider orb slots', () => {
  it('SUMMON sits just above SWING, same right column', () => {
    const src = read('../app/page.jsx');
    // The SUMMON button: right 18, bottom 148, 56×56.
    const summon = src.slice(src.indexOf('SUMMON orb (Merlin, Nov 27'));
    assert.match(summon, /right: 'calc\(env\(safe-area-inset-right, 0px\) \+ 18px\)'/);
    assert.match(summon, /bottom: 'calc\(env\(safe-area-inset-bottom, 0px\) \+ 148px\)'/);
    assert.match(summon, /width: 56, height: 56/);
    // 12 px clearance above SWING's top (80 + 56 = 136).
    const summonBottom = 148;
    const swingTop = SWING.bottom + SWING.size;
    assert.ok(summonBottom - swingTop >= 12, `SUMMON clears SWING by ${summonBottom - swingTop}px`);
    assert.ok(summonBottom - swingTop <= 14, 'hub clearance habit is ~12–14 px');
  });

  it('DISMOUNT takes SUMMON’s exact slot while riding — the two never stack', () => {
    const src = read('../app/page.jsx');
    // The second onClick={toggleGlider} button is DISMOUNT (the
    // first is SUMMON); its gate is on_glider/to_glider.
    const first = src.indexOf('onClick={toggleGlider}');
    const second = src.indexOf('onClick={toggleGlider}', first + 1);
    assert.ok(second > first, 'two toggleGlider buttons');
    const gate = src.lastIndexOf("appState === 'on_glider'", second);
    assert.ok(gate > first, 'DISMOUNT gates on the riding states');
    const dismount = src.slice(second, second + 900);
    assert.match(dismount, /right: 'calc\(env\(safe-area-inset-right, 0px\) \+ 18px\)'/);
    assert.match(dismount, /bottom: 'calc\(env\(safe-area-inset-bottom, 0px\) \+ 148px\)'/);
    assert.match(dismount, /width: 56, height: 56/);
    assert.match(dismount, /aria-label="Dismount the solar-sail glider"/);
    // SUMMON gates on hub_freeroam, DISMOUNT on on_glider/to_glider.
    const summonGate = src.includes("appState === 'hub_freeroam' && !showEarthVehicleSelect && (\n        <button\n          type=\"button\"\n          onClick={toggleGlider}");
    assert.ok(summonGate, 'SUMMON renders only in freeroam');
  });

  it('the variant picker is gone — no picker orbs, no picker logic', () => {
    const src = read('../app/page.jsx');
    // Merlin, Dec 9, 2026: the three circled orbs go, the home orb
    // takes their slot. Nothing in the page may render or drive a
    // variant picker any more.
    assert.doesNotMatch(src, /variant picker \(Merlin, Nov 27/);
    assert.doesNotMatch(src, /GLIDER_VARIANTS\.map/);
    assert.doesNotMatch(src, /pickGliderVariant/);
    assert.doesNotMatch(src, /Choose a glider/);
    // The stored variant still feeds SUMMON (default Dart) — the lib
    // and the summon orb are untouched by the removal.
    assert.match(src, /getGliderVariant\(gliderVariant\)\.name/);
    assert.match(src, /getGliderVariant\(gliderVariant\)\.sail/);
  });

  it('the home orb sits where the picker was, same right column', () => {
    const src = read('../app/page.jsx');
    // Anchor on the JSX button comment ('a plain circle orb') — the
    // homeFlightRef comment above the ref shares the same header text.
    const homeStart = src.indexOf('HUB HOME BUTTON (Merlin, Dec 9, 2026): a plain circle orb');
    const homeEnd = src.indexOf('HUB ANGLE VIEW orb', homeStart);
    const home = src.slice(homeStart, homeEnd);
    // 56×56 plain circle orb, bottom 216 — 12 px above SUMMON's top
    // (148 + 56 = 204), right 18, same column as SUMMON.
    assert.match(home, /onClick=\{goHome\}/);
    assert.match(home, /right: 'calc\(env\(safe-area-inset-right, 0px\) \+ 18px\)'/);
    assert.match(home, /bottom: 'calc\(env\(safe-area-inset-bottom, 0px\) \+ 216px\)'/);
    assert.match(home, /width: 56, height: 56/);
    assert.match(home, /aria-label="Home: return to the spawn point"/);
    const homeBottom = 216;
    const summonTop = 148 + 56;
    assert.ok(homeBottom - summonTop >= 12, `home clears SUMMON by ${homeBottom - summonTop}px`);
    // Plain circle orb — no OrbButton, no video, one centred glyph.
    assert.doesNotMatch(home, /OrbButton/);
    assert.doesNotMatch(home, /<video/);
    assert.match(home, /rounded-full/);
    assert.match(home, /<svg[^>]*viewBox="0 0 30 30"/);
    // Same freeroam gate as SUMMON.
    assert.match(home, /appState === 'hub_freeroam' && !showEarthVehicleSelect/);
  });

  it('the column clears the FLIGHT AXIS pill and SWING at 320 px and 390 px wide', () => {
    // Vertical stack, bottom-up: pill tops out ~66; SWING 80–136;
    // SUMMON 148–204; home 216–272 (one 56 px orb). Every gap ≥ 12 px, and
    // the right column (right 18, 56 wide) never reaches the
    // bottom-centre pill at either width: at 320 px the pill is
    // ~150 px wide centred (~85–235), the column starts at 320−18−56
    // = 246 — clear by 11 px; at 390 px it starts at 316 — clear.
    const gaps = [
      ['pill → SWING', PILL_TOP, SWING.bottom],
      ['SWING → SUMMON', SWING.bottom + SWING.size, 148],
      ['SUMMON → home', 148 + 56, 216],
    ];
    for (const [label, top, bottom] of gaps) {
      assert.ok(bottom - top >= 12, `${label}: gap ${bottom - top}px`);
    }
    for (const width of [320, 390]) {
      const columnLeft = width - 18 - 56;
      const pillRight = width / 2 + 75; // ~150 px pill, centred
      assert.ok(columnLeft > pillRight, `${width}px: column starts ${columnLeft}, pill ends ~${pillRight}`);
    }
  });

  it('SUMMON and DISMOUNT are plain circle orbs — no video wrap, no glow, no OrbButton', () => {
    const src = read('../app/page.jsx');
    const block = src.slice(src.indexOf('SUMMON orb (Merlin, Nov 27'));
    const end = block.indexOf('HUB BASEBALL QUIT orb');
    // JSX only — the comment above it names the things it forbids.
    const jsx = block.slice(block.indexOf('*/') + 2, end);
    assert.doesNotMatch(jsx, /OrbButton/);
    assert.doesNotMatch(jsx, /<video/);
    assert.match(jsx, /rounded-full/);
    assert.match(jsx, /GliderSummonBall/);
  });
});
