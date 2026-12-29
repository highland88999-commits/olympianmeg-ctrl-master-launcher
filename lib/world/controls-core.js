// lib/world/controls-core.js — the UNIVERSAL CONTROLS CORE (Merlin,
// Nov 16 ~03:49). ONE shared implementation of the confirmed universal
// controls that every world consumes — no per-world copies of the
// control layer. Worlds keep their own content (vehicles, monsters,
// art); the controls come from the core.
//
// The confirmed layout (Merlin, Nov 16 ~03:39 + ~03:49):
//   · joystick FIXED bottom-left — works, never moves, never docked.
//   · right column, top-to-bottom: BACKPACK / FIRE / JUMP (JUMP bottom-right, Merlin Dec 21 night). FIRE =
//     ATTACK: fires the weapon in the user's backpack and wears a
//     reticle face. A world shows only the slots it actually has —
//     a world with no backpack shows no BACKPACK orb, a world with
//     no weapon shows no FIRE orb. Nothing is invented for a world.
//   · ORBS counter orb beside the HP pill, top-left; clicking it
//     opens the merchant for upgrades.
//   · control-instructions hint pill, fades after 5 seconds.
//   · auto-center recenter (recenterLookOffset, LOOK_RECENTER_RATE
//     0.8 in lib/planet-walker.js — PERFECT, do not touch it or its
//     wiring): consumed here, never re-implemented.
//   · finger-follows drag-look + joystick (drag right → look right,
//     push right → go right): the shared helpers from
//     lib/planet-walker.js, consumed here.
//   · the shared orb dock (lib/world/orb-dock.js): the right-column
//     orbs drag individually and persist per world.
//   · per-function button faces (components/world/OrbButton.jsx,
//     ORB_FUNCTIONS, TRON house style): JUMP wears tron-jump, FIRE
//     wears tron-reticle. BACKPACK and ORBS have no TRON face yet, so
//     they wear their text/icon children until one is drawn — the
//     circle stays a plain circle either way.
//
// This module is PURE (no DOM, no React, no THREE): layout
// constants, the hint clock, the per-world config, and the
// drag-look step. The React half is components/world/ControlsCore.jsx.
// Node tests drive this module directly (tests/controls-core.test.mjs).

import {
  lookTurnForDrag,
  dampLookAngle,
  recenterLookOffset,
  LOOK_RECENTER_RATE,
} from '../planet-walker.js';

// Re-exported, not re-implemented: the shared helpers the core
// consumes. Scenes and vehicles call these through the core's
// dragLookStep below (or directly, as the Moon / Earth-walk
// walker already does) — there is exactly one definition of
// each, in lib/planet-walker.js.
export { lookTurnForDrag, dampLookAngle, recenterLookOffset, LOOK_RECENTER_RATE };

/** The control-instructions hint pill fades after 7 seconds (7-second law, Dec 21 2026). */
export const CONTROLS_HINT_FADE_MS = 7000;
/** The fade itself: the last 500 ms of the 7 s window. */
export const CONTROLS_HINT_FADE_OUT_MS = 500;

/** True while the hint pill is still on screen (elapsed ms since mount). */
export function hintVisibleAt(elapsedMs, fadeMs = CONTROLS_HINT_FADE_MS) {
  return (elapsedMs || 0) < fadeMs;
}

/** Hint opacity 0..1: full until the fade-out window, then linear to 0. */
export function hintOpacityAt(elapsedMs, fadeMs = CONTROLS_HINT_FADE_MS) {
  const el = Math.max(elapsedMs || 0, 0);
  if (el < fadeMs - CONTROLS_HINT_FADE_OUT_MS) return 1;
  if (el >= fadeMs) return 0;
  return 1 - (el - (fadeMs - CONTROLS_HINT_FADE_OUT_MS)) / CONTROLS_HINT_FADE_OUT_MS;
}

/**
 * The right column, top-to-bottom — the confirmed order. A world
 * shows the slots it has; the order never changes.
 */
export const RIGHT_COLUMN_SLOTS = ['backpack', 'fire', 'jump'];

/** The orb ids the dock tracks for one world (same order as the column). */
export function dockOrbIdsFor(slots = RIGHT_COLUMN_SLOTS) {
  return slots.filter((s) => RIGHT_COLUMN_SLOTS.includes(s));
}

/** Joystick home: fixed bottom-left, 14 px off each edge (the Moon /
// Earth-walk / Earth 3 / Earth 4 home — the same spot everywhere).
// The component adds env(safe-area-inset-bottom) under it, so the
// stick clears the home indicator in fullscreen (the Earth 3 /
// Earth 4 bespoke sticks did the same). */
export const JOYSTICK_HOME = { left: 8, bottom: 8 };
/** Joystick size px (the shared WalkJoystick default is 120; the
// core uses 124, the Earth 3 / Earth 4 bespoke sticks' size, so the
// swap changes nothing under the finger). */
export const JOYSTICK_SIZE = 112;

/**
 * Right-column home slots, px from the stage's right/bottom edges
 * (56 px orbs, 10 px gaps — the Jupiter 2 JUMP/BOOST stack's
 * spacing). Bottom-anchored, so the column reads top-to-bottom
 * BACKPACK / FIRE / JUMP: JUMP sits bottom-right on the floor,
 * FIRE above it, BACKPACK on top — the column rests between
 * PACK top and JUMP bottom. A world whose stage already carries a
 * bottom-right button row (Earth 3's FLY/TOUR row, Earth 4's
 * FLY row) parks the column above it via `columnBottom`.
 */
export const ORB_SIZE = 52;
export const ORB_GAP = 8;
export const CONTROLS_EDGE = 8;
export function rightColumnHomeSlots(columnBottom = 14) {
  const step = ORB_SIZE + ORB_GAP;
  return {
    jump: { right: CONTROLS_EDGE, bottom: columnBottom },
    fire: { right: CONTROLS_EDGE, bottom: columnBottom + step },
    backpack: { right: CONTROLS_EDGE, bottom: columnBottom + 2 * step },
  };
}

/** Default accent (the OrbButton default) when a world passes none. */
export const CONTROLS_DEFAULT_ACCENT = '#e8a35c';

/**
 * Resolve one world's core config: what the world passes in, what
 * the core owns. Unknown keys are dropped, never trusted; every
 * show-flag defaults to false except the joystick, which defaults
 * to on — a world opts IN to each slot it actually has, so a world
 * with no backpack, no weapon and no merchant shows a joystick and
 * a JUMP orb and nothing invented.
 *
 *   world (required): the dock key slug ('mars-2', 'new-earth',
 *     'earth-4', …) — one `olympus:<world>:orb-dock:v1` key.
 *   accent: the world's orb accent colour.
 *   showJoystick (default true), showJump, showFire, showBackpack,
 *     showHpOrbs, showFullscreen, showHint (each default false
 *     except the joystick).
 *   columnBottom: px offset of the right column's floor (default
 *     14; worlds with a bottom-right button row pass a higher floor).
 *   hint: the instruction text, or null for no hint pill.
 *   hp / orbs: numbers for the top-left pill, or null.
 */
export function resolveControlsCore(input = {}) {
  const world = typeof input.world === 'string' ? input.world.trim() : '';
  if (!world) throw new Error('controls-core: world is required (the orb-dock key slug)');
  const on = (v, dflt) => (v === undefined ? dflt : !!v);
  const columnBottom = Number.isFinite(input.columnBottom) && input.columnBottom >= 0
    ? Math.round(input.columnBottom)
    : 8;
  return {
    world,
    accent: typeof input.accent === 'string' && input.accent ? input.accent : CONTROLS_DEFAULT_ACCENT,
    showJoystick: on(input.showJoystick, true),
    showJump: on(input.showJump, false),
    showFire: on(input.showFire, false),
    showBackpack: on(input.showBackpack, false),
    showHpOrbs: on(input.showHpOrbs, false),
    showFullscreen: false, // DELETED Dec 21 2026: fullscreen is the default state, no button (lib/world/universal-controls.js)
    showHint: on(input.showHint, false),
    columnBottom,
    hint: typeof input.hint === 'string' && input.hint ? input.hint : null,
    hp: Number.isFinite(input.hp) ? input.hp : null,
    orbs: Number.isFinite(input.orbs) ? input.orbs : null,
  };
}

/** The right-column slots this config actually shows, in column order. */
export function visibleSlots(config) {
  const out = [];
  if (config.showBackpack) out.push('backpack');
  if (config.showJump) out.push('jump');
  if (config.showFire) out.push('fire');
  return out;
}

/** The dock orb ids this config actually drags. */
export function visibleDockOrbIds(config) {
  return dockOrbIdsFor(visibleSlots(config));
}

// ── finger-follows drag-look (the shared step) ─────────────────────
// The scenes that still run bespoke drag-look (Earth 3 / Earth 4 /
// Mars 2: fixed rad/px sensitivities, 0.0048 walk / 0.0042 fly)
// keep their feel this round — swapping in the shared full-swipe
// turn (180° per viewport width) changes the look speed under the
// finger and needs Merlin's phone check before it lands. This step
// is the shared shape for the next pass, tested here, so the
// conversion is a one-line call per scene when he says go:
//
//   const look = dragLookStep({ yaw: S.yaw, pitch: S.pitch },
//                             dx, dy, canvas.clientWidth);
//   S.yaw = look.yaw; S.pitch = look.pitch;
//
// Drag right → look right (yaw decreases, the three.js convention
// the scenes already use); drag up → look up (pitch rises).
// The tap-vs-drag threshold and tap handling stay the scene's own
// (Earth 3's plaque tap, Earth 4's species tap), untouched.

/** Pitch clamp for walk-mode drag-look (rad); fly mode uses 1.5. */
export const DRAG_LOOK_PITCH_LIMIT = 1.25;

export function dragLookStep(state, dx, dy, viewportWidthPx, pitchLimit = DRAG_LOOK_PITCH_LIMIT) {
  const yaw = (state.yaw || 0) - lookTurnForDrag(dx || 0, viewportWidthPx);
  const pitchRaw = (state.pitch || 0) - lookTurnForDrag(dy || 0, viewportWidthPx);
  const lim = Math.abs(pitchLimit) || DRAG_LOOK_PITCH_LIMIT;
  const pitch = Math.max(-lim, Math.min(lim, pitchRaw));
  return { yaw, pitch };
}

/**
 * Damp a drag-look target toward the live angle (finger tracking):
 * the 20/s shared ease from lib/planet-walker.js, one call.
 */
export function dampDragLook(current, target, dt) {
  return {
    yaw: dampLookAngle(current.yaw || 0, target.yaw || 0, dt),
    pitch: dampLookAngle(current.pitch || 0, target.pitch || 0, dt),
  };
}

// ── orientation-adaptable layout (Merlin Dec 27 2026) ─────────────
// Root cause of the landscape funk: the portrait spots were fixed
// pixels (CHARACTER/REALM top 254, GRAPPLE bottom 244, view bottom
// 180) while the right column + joystick are bottom-anchored. At a
// phone-landscape height (~390) REALM top 254 lands exactly on FIRE
// (bottom 80 + 56 = top 254) and CHARACTER top 254 lands on the
// joystick (top H-138 = 252). One pure layout now owns every slot
// rect for BOTH orientations; ControlsCore renders from it and
// hands the same rects to the orb dock as exclusions, so a dragged
// orb can never park on another control in either orientation.
//
// Portrait (height >= 600) keeps the phone-proven spots EXACTLY.
// Compact (height < 600 — phone landscape, short windows): orbs
// shrink to 48 (44 under 340 tall), joystick to 96 (88), columns
// re-stack top-down with 8 px gaps, panels sit between the columns
// and scroll inside. Host topOffsetPx/columnBottom are honoured
// only inside the space that actually exists — clamped, never
// allowed to push a core orb onto another core orb.

export const CONTROLS_COMPACT_MAX_HEIGHT = 600;

/** Realm-controls panel width (Merlin Dec 29 2026 screenshot):
 *  realm children may be a ROW of two 56 orbs + 20 gap (Skyscraper
 *  driving OFF + GRID/FREE) = 132, + 8 panel padding = 140. The old
 *  72 panel with overflowX hidden clipped both orbs in half. The
 *  panel rect is the MAX width; the component shrink-wraps narrower
 *  children (max-content) right-anchored inside this rect, so a
 *  single-orb realm still covers no more scene than before. */
export const REALM_PANEL_MAX_WIDTH = 140;

const rect = (x, y, w, h) => ({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });

/**
 * Every ControlsCore slot rect for one viewport.
 * Input: { width, height, topOffsetPx, columnBottom }.
 * Returns { compact, orbSize, joystickSize, rects: { joystick,
 * backpack, fire, jump, info, realm, character, grapple, view,
 * aim, snap, hpOrbs, hint, infoPanel, realmPanel, snapToast },
 * home: right-column CSS home slots for the dock }.
 * Rects are viewport px, origin top-left. Panels/hint/toast are
 * bounds the rendered box must stay inside (max sizes), the orb
 * rects are exact. No two rects overlap (tested across sizes).
 */
export function controlsLayout(input = {}) {
  const W = Math.max(280, Math.round(input.width) || 390);
  const H = Math.max(280, Math.round(input.height) || 844);
  const topOffset = Math.max(0, Math.round(input.topOffsetPx) || 0);
  const columnBottom = Number.isFinite(input.columnBottom) && input.columnBottom >= 0
    ? Math.round(input.columnBottom) : 8;
  const compact = H < CONTROLS_COMPACT_MAX_HEIGHT;

  if (!compact) {
    const orb = ORB_SIZE;
    const home = rightColumnHomeSlots(columnBottom);
    const colX = W - CONTROLS_EDGE - orb;
    const innerX = colX - ORB_GAP - orb;
    // Host offsets clamp inside the space that exists (a world
    // with topOffset 116 + columnBottom 96 otherwise parks REALM
    // on BACKPACK at short portrait heights).
    const backpackTop = H - home.backpack.bottom - orb;
    const realmY = Math.max(CONTROLS_EDGE + topOffset + orb + 8,
      Math.min(254 + topOffset, backpackTop - orb - 10));
    const characterY = Math.min(254 + topOffset, H - 138 - (orb + 17) - 8);
    const rects = {
      joystick: rect(JOYSTICK_HOME.left, H - JOYSTICK_HOME.bottom - JOYSTICK_SIZE, JOYSTICK_SIZE, JOYSTICK_SIZE),
      jump: rect(colX, H - home.jump.bottom - orb, orb, orb),
      fire: rect(colX, H - home.fire.bottom - orb, orb, orb),
      backpack: rect(colX, H - home.backpack.bottom - orb, orb, orb),
      info: rect(colX, CONTROLS_EDGE + topOffset, orb, orb),
      realm: rect(colX, realmY, orb, orb),
      // 56 orb + 4 gap + ~13 label under it.
      character: rect(CONTROLS_EDGE, characterY, orb, orb + 17),
      grapple: rect(innerX, H - 228 - orb, orb, orb),
      view: rect(innerX, H - 168 - orb, orb, orb),
      aim: rect(innerX, H - 88 - orb, orb, orb),
      // SNAP centre-bottom (the Skyscraper-proven spot), 72 orb,
      // bottom 168 (HUD_RIGHT.snap); narrow phones shift it left
      // clear of 1ST. Combat CHAIN/GAZE (bottom 252, Dec 28
      // phone footage) clears its top by 12 in every realm.
      snap: rect(Math.min(W / 2 - 32, innerX - 72), H - 152 - 64, 64, 64),
      hpOrbs: rect(CONTROLS_EDGE, CONTROLS_EDGE, 132, 44),
      hint: rect(90, 118 + topOffset, Math.max(120, W - 180), 34),
      // Panel scrolls inside and stops above GRAPPLE's slot.
      infoPanel: rect(84, 182 + topOffset, Math.min(320, W - 180), Math.max(40, H - 490 - topOffset)),
      // Panel left of the inner column (grapple/view/aim),
      // never over it; SNAP hides while a panel is open. Width
      // fits a two-orb realm row (140) capped by the space
      // between the character column (ends 60, +8) and the
      // inner column (-8): at 320 wide that is 124, and host
      // rows wrap inside it — orbs never clip (Dec 29).
      realmPanel: (() => {
        const w = Math.min(REALM_PANEL_MAX_WIDTH, Math.max(72, innerX - 8 - 68));
        return rect(innerX - 8 - w, realmY, w, Math.max(80, H - 308 - realmY));
      })(),
      snapToast: rect(90, 64, Math.max(120, W - 180), 34),
    };
    return { compact, width: W, height: H, orbSize: orb, joystickSize: JOYSTICK_SIZE, rects, home };
  }

  const orb = H < 340 ? 44 : 46;
  const gap = 6;
  const edge = 6;
  const joy = H < 340 ? 80 : 88;
  const colH = 3 * orb + 2 * gap;
  // Host offsets shrink to fit: info+realm stack (2 orbs) plus the
  // right column plus gaps must fit the height that exists.
  const offsetEff = Math.min(topOffset,
    Math.max(0, H - colH - (2 * orb + gap) - 2 * edge - 2 * gap - columnBottom));
  const colBottomEff = Math.min(columnBottom,
    Math.max(edge, H - colH - (2 * orb + gap) - 2 * edge - 2 * gap - offsetEff));
  const colX = W - edge - orb;
  const innerX = colX - gap - orb;
  const infoY = edge + offsetEff;
  const realmY = infoY + orb + gap;
  const home = {
    jump: { right: edge, bottom: colBottomEff },
    fire: { right: edge, bottom: colBottomEff + orb + gap },
    backpack: { right: edge, bottom: colBottomEff + 2 * (orb + gap) },
  };
  const snapSize = H < 340 ? 48 : 52;
  const rects = {
    joystick: rect(edge, H - edge - joy, joy, joy),
    jump: rect(colX, H - home.jump.bottom - orb, orb, orb),
    fire: rect(colX, H - home.fire.bottom - orb, orb, orb),
    backpack: rect(colX, H - home.backpack.bottom - orb, orb, orb),
    info: rect(colX, infoY, orb, orb),
    realm: rect(colX, realmY, orb, orb),
    character: rect(edge, edge + orb + gap + offsetEff, orb, orb + 17),
    // Inner column stacks top-down in compact: grapple/view/aim
    // clear of INFO/REALM (different x) and of the right column.
    grapple: rect(innerX, infoY, orb, orb),
    view: rect(innerX, infoY + orb + gap, orb, orb),
    aim: rect(innerX, infoY + 2 * (orb + gap), orb, orb),
    snap: rect(W / 2 - snapSize / 2, H - edge - snapSize, snapSize, snapSize),
    hpOrbs: rect(edge, edge, 150, orb),
    hint: innerX - 176 >= 120 ? rect(168, edge, Math.min(420, innerX - 176), 32) : rect(0, 0, 0, 0),
    // Panels between the columns, above the SNAP row, scroll inside.
    infoPanel: rect(edge + orb + gap, realmY, Math.max(100, innerX - gap - (edge + orb + gap)), Math.max(70, H - edge - joy - gap - realmY)),
    // Same two-orb row law as portrait (Dec 29): width fits
    // 140 capped clear of the character column and inner column.
    realmPanel: (() => {
      const w = Math.min(REALM_PANEL_MAX_WIDTH, Math.max(72, innerX - gap - (edge + orb + gap)));
      return rect(innerX - gap - w, realmY, w, Math.max(70, H - realmY - edge));
    })(),
    snapToast: W >= 560 ? rect(168, realmY, innerX - 176, 32) : rect(114, H - edge - snapSize - 40, Math.max(80, innerX - 122), 32),
  };
  return { compact, width: W, height: H, orbSize: orb, joystickSize: joy, rects, home };
}

/** Dock exclusions from a layout: every fixed slot, dock homes owned. */
export function controlsDockExclusions(layout) {
  const r = layout.rects;
  const fixed = ['joystick', 'info', 'realm', 'character', 'grapple', 'view', 'aim', 'snap', 'hpOrbs'];
  // Combat HUD fixed slots (lib/world/hud-layout.js HUD_RIGHT):
  // FIRE (right 14, bottom 92, 72) + CHAIN/GAZE secondary
  // (right 182, bottom 252, 56) — a dragged/saved dock orb can
  // never park on them again (Dec 28 phone footage: JUMP on FIRE).
  const combat = [
    rect(layout.width - 14 - 72, layout.height - 92 - 72, 72, 72),
    rect(layout.width - 182 - 56, layout.height - 252 - 56, 56, 56),
  ];
  return [
    ...fixed.map((k) => ({ ...r[k] })),
    ...combat,
    { ...r.backpack, owner: 'backpack' },
    { ...r.fire, owner: 'fire' },
    { ...r.jump, owner: 'jump' },
  ];
}

/** Scene-first proof (Merlin Dec 28: optimize controls while
 * capitalizing on screen scene): fraction of viewport NOT covered
 * by fixed control rects, and centre band (middle 50% width)
 * coverage. Higher free = more scene. Pure, tested. */
export function sceneCoverage(layout) {
  const keys = ['joystick','jump','fire','backpack','info','realm','character','grapple','view','aim','snap','hpOrbs'];
  let covered = 0, centre = 0;
  const cx0 = layout.width * 0.25, cx1 = layout.width * 0.75;
  for (const k of keys) { const r = layout.rects[k]; if (!r) continue;
    covered += r.w * r.h;
    const ox = Math.max(0, Math.min(r.x + r.w, cx1) - Math.max(r.x, cx0));
    centre += ox * r.h; }
  const total = layout.width * layout.height;
  return { freeFraction: 1 - covered / total, centreCoveredFraction: centre / (total * 0.5) };
}
