// tests/enyo-overlap.test.mjs — Enyo button-overlap fix, Dec 4 2026.
//
// Merlin's order (Dec 3 ~21:29): "Make sure no buttons overlap each other."
// Measured on the sight-fix build-5 server (390x844, headless iPhone):
//   * The Nexus radio dock, collapsed, occupies the bottom 104px (56px bar +
//     ~48px transport strip) at z-70. It covered the bottom 32px of the
//     JUMP/RELOAD/SWAP row (orb centres sat on the dock's top edge) and all
//     of the health/ammo readouts. RELOAD taps never landed.
//   * The Concourse Orb (bottom 96, right 18, z-58) covered SWAP's centre
//     and FIRE's bottom edge. House pattern (bike/baseball/hockey/soccer):
//     the Orb YIELDS — it lifts clear of a game's bottom-right column.
//     Enyo was missing from the yield list.
// Fix (this round):
//   * page.jsx: every bottom-anchored playing-HUD element is raised 6rem
//     (column/joystick 4.5rem -> 10.5rem; health/ammo 1.25rem -> 7.25rem),
//     and the page announces 'olympus:enyo-orbs' { visible } while the
//     column is up.
//   * Concourse.jsx: ENYO_ORBS_EVENT + enyoOut + lift 240 in yieldLift.
// These source-level checks pin the geometry chain end to end, so a future
// edit that moves the orbs back under the dock (or drops the yield) fails
// loudly instead of shipping silently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = readFileSync(join(root, 'app/enyo/page.jsx'), 'utf8');
const concourse = readFileSync(join(root, 'components/Concourse.jsx'), 'utf8');

// Measured constants (probe-overlap-measure.mjs, 390x844, collapsed dock).
const DOCK_H_PX = 104; // 56px bar + ~48px transport strip
const CONCOURSE_ANCHOR_BOTTOM_PX = 96; // Orb's default bottom edge
const CONCOURSE_SIZE_PX = 56;
const MIN_CLEAR_PX = 8; // every bottom-anchored element clears the dock by >= this

// Parse a `bottom-[calc(Xrem+env(safe-area-inset-bottom))]` offset (px) for a
// given anchor regex. Returns the rem value in px (1rem = 16px).
const bottomPx = (src, anchorRe) => {
  const m = src.match(anchorRe);
  assert.ok(m, `bottom offset not found for ${anchorRe}`);
  return parseFloat(m[1]) * 16;
};
// Parse a Tailwind `w-N h-N` size (px) for a given aria-label. The className
// sits BEFORE the aria-label in each orb's JSX, so search the window just
// before the label and take the LAST size pair in it.
const orbSizePx = (src, aria) => {
  const idx = src.indexOf(`aria-label="${aria}"`);
  assert.ok(idx >= 0, `orb not found: ${aria}`);
  const window = src.slice(Math.max(0, idx - 2500), idx);
  const sizes = [...window.matchAll(/\bw-(\d+)\s+h-(\d+)\b/g)];
  assert.ok(sizes.length, `size not found for ${aria}`);
  const last = sizes[sizes.length - 1];
  return { w: parseInt(last[1], 10) * 4, h: parseInt(last[2], 10) * 4 };
};

test('overlap: orb column bottom clears the dock AND the Concourse Orb anchor', () => {
  // Right column: `absolute right-5 bottom-[calc(10.5rem+...)]`.
  const colBottom = bottomPx(page, /absolute right-5 bottom-\[calc\(([\d.]+)rem\+env\(safe-area-inset-bottom\)\)\]/);
  assert.ok(colBottom >= DOCK_H_PX + MIN_CLEAR_PX,
    `column bottom ${colBottom}px must clear the ${DOCK_H_PX}px dock by >= ${MIN_CLEAR_PX}px`);
  assert.ok(colBottom >= CONCOURSE_ANCHOR_BOTTOM_PX + CONCOURSE_SIZE_PX + MIN_CLEAR_PX,
    `column bottom ${colBottom}px must clear the Concourse Orb top (${CONCOURSE_ANCHOR_BOTTOM_PX + CONCOURSE_SIZE_PX}px) by >= ${MIN_CLEAR_PX}px`);
});

test('overlap: joystick bottom clears the dock', () => {
  const joyBottom = bottomPx(page, /absolute left-6 bottom-\[calc\(([\d.]+)rem\+env\(safe-area-inset-bottom\)\)\]/);
  assert.ok(joyBottom >= DOCK_H_PX + MIN_CLEAR_PX,
    `joystick bottom ${joyBottom}px must clear the ${DOCK_H_PX}px dock by >= ${MIN_CLEAR_PX}px`);
});

test('overlap: health + ammo readouts clear the dock', () => {
  // Health: `absolute left-4 bottom-[calc(7.25rem+...)]`.
  // Ammo:   `absolute right-4 bottom-[calc(7.25rem+...)]`.
  const health = bottomPx(page, /absolute left-4 bottom-\[calc\(([\d.]+)rem\+env\(safe-area-inset-bottom\)\)\]/);
  const ammo = bottomPx(page, /absolute right-4 bottom-\[calc\(([\d.]+)rem\+env\(safe-area-inset-bottom\)\)\]/);
  for (const [name, b] of [['health', health], ['ammo', ammo]]) {
    assert.ok(b >= DOCK_H_PX + MIN_CLEAR_PX,
      `${name} bottom ${b}px must clear the ${DOCK_H_PX}px dock by >= ${MIN_CLEAR_PX}px`);
  }
});

test('overlap: orb column rows do not overlap each other (gap separates them)', () => {
  // Row 1 (AIM 64 + FIRE 80) and row 2 (JUMP/RELOAD/SWAP 56) live in two
  // flex rows inside a `flex-col ... gap-3` column, so the rows are 12px apart.
  assert.ok(page.includes('flex flex-col items-end gap-3'), 'orb column must be a flex-col with a 12px gap');
  const aim = orbSizePx(page, 'Aim down sights');
  const fire = orbSizePx(page, 'Fire');
  const jump = orbSizePx(page, 'Jump');
  const reload = orbSizePx(page, 'Reload');
  const swap = orbSizePx(page, 'Swap weapon');
  assert.deepEqual([aim.h, fire.h, jump.h, reload.h, swap.h], [64, 80, 56, 56, 56]);
  const colH = Math.max(aim.h, fire.h) + 12 + jump.h; // 80 + 12 + 56 = 148
  assert.equal(colH, 148, 'column height must be 148px (row1 80 + gap 12 + row2 56)');
});

test('overlap: Concourse Orb lift clears the raised column top by >= 16px', () => {
  // Column top edge (px from viewport bottom) = bottom offset + column height.
  const colBottom = bottomPx(page, /absolute right-5 bottom-\[calc\(([\d.]+)rem\+env\(safe-area-inset-bottom\)\)\]/);
  const colTop = colBottom + 148;
  const liftMatch = concourse.match(/\(enyoOut && !orbCustom \? (\d+) : 0\)/);
  assert.ok(liftMatch, 'yieldLift must have an enyoOut term');
  const lift = parseInt(liftMatch[1], 10);
  const clearance = CONCOURSE_ANCHOR_BOTTOM_PX + lift - colTop;
  assert.ok(clearance >= 16,
    `Orb lift ${lift} must clear the column top (${colTop}px from bottom) by >= 16px; got ${clearance}px`);
});

test('overlap: Enyo announces its column on the house bus while it is up', () => {
  // The announce condition must be EXACTLY the render condition of the
  // mobile controls block (isTouch && playing && !paused).
  assert.ok(page.includes("window.dispatchEvent(new CustomEvent('olympus:enyo-orbs', { detail: { visible: isTouch && phase === 'playing' && !paused } }))"),
    'page must dispatch olympus:enyo-orbs with visible = isTouch && playing && !paused');
  assert.ok(page.includes("window.dispatchEvent(new CustomEvent('olympus:enyo-orbs', { detail: { visible: false } }))"),
    'page must dispatch olympus:enyo-orbs { visible: false } on unmount');
  assert.ok(page.includes('{isTouch && phase === \'playing\' && !paused && ('),
    'the mobile controls render condition must match the announce condition');
});

test('overlap: Concourse listens for the Enyo event and yields', () => {
  assert.ok(concourse.includes("export const ENYO_ORBS_EVENT = 'olympus:enyo-orbs';"),
    'Concourse must export ENYO_ORBS_EVENT');
  assert.ok(concourse.includes('const [enyoOut, setEnyoOut] = useState(false);'),
    'Concourse must track enyoOut');
  assert.ok(concourse.includes('window.addEventListener(ENYO_ORBS_EVENT, onEnyoOrbs);'),
    'Concourse must listen for ENYO_ORBS_EVENT');
  assert.ok(concourse.includes('window.removeEventListener(ENYO_ORBS_EVENT, onEnyoOrbs);'),
    'Concourse must remove the ENYO_ORBS_EVENT listener on unmount');
  assert.ok(concourse.includes('(enyoOut && !orbCustom ? 240 : 0)'),
    'yieldLift must include the enyoOut term (240)');
});

test('overlap: the yield still respects a user-placed Orb', () => {
  // A dragged Orb stays where the user left it (same !orbCustom rule as
  // bike/baseball/hockey/soccer) — the lift must be gated on !orbCustom.
  const liftLine = concourse.match(/const yieldLift = ([^\n]+);/);
  assert.ok(liftLine, 'yieldLift line must exist');
  assert.ok(/enyoOut && !orbCustom/.test(liftLine[1]),
    'the Enyo lift must be gated on !orbCustom');
});
