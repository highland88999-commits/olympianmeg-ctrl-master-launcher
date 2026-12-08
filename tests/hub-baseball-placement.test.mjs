// tests/hub-baseball-placement.test.mjs
// Headless tests for lib/hub-baseball/placement.js — the pieces must
// clear Earth, the god-planet ring, the tower ring and the asteroid belt,
// with real numbers.
// Symmetry round (Dec 8, 2026): the ball, plate and scoreboard moved
// from ring 2 to ring 1 (slot 2, -120°) and the ball halved (r 55 →
// 27.5). The plate still rests on the ball's top (5 above it); the
// scoreboard still sits beside the ball on the right.
// Run: node --test tests/hub-baseball-placement.test.mjs (from the repo root).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BALL_RADIUS,
  BALL_REST,
  BALL_RING_INDEX,
  BLUE_STAR_POS,
  BLUE_STAR_RADIUS,
  OLD_BALL_REST,
  PLATE_POS,
  PLATE_VIEW_LOOKAT,
  PLATE_VIEW_POS,
  SCOREBOARD_POS,
  asteroidBeltClearance,
  clearancesFor,
  dist3,
  earthSurfaceClearance,
  hubRadial,
  isPlacementClear,
  nearestTowerCentreDistance,
  placementClearances,
  satelliteLaneClearance,
  towerRingClearance,
} from '../lib/hub-baseball/placement.js';
import { hubOrbitRingRadius } from '../lib/hub-orbit-rings.js';

const approx = (actual, expected, tol, label) => {
  assert.ok(Math.abs(actual - expected) <= tol, `${label}: got ${actual}, want ${expected} ± ${tol}`);
};

describe('constants', () => {
  it('pins the contract positions', () => {
    // Symmetry round (Dec 8, 2026, Merlin): the plate sits directly
    // above the halved ball on ring 1 — not at the old ring-2 spot,
    // not beside it.
    assert.deepEqual(PLATE_POS, [-245, 67.5, -506]);
    // Symmetry round (Dec 8, 2026, Merlin): the ball sits on orbit
    // ring 1, slot 2, evenly spaced with the planets; the scoreboard
    // sits beside it. The ball is halved: r 27.5, diameter 55.
    assert.deepEqual(BALL_REST, [-245, 35, -506]);
    assert.equal(BALL_RING_INDEX, 1);
    assert.equal(BALL_RADIUS, 27.5);
    assert.deepEqual(SCOREBOARD_POS, [-167, 35, -551]);
    // The blue giant star stands where the ball used to rest — and
    // keeps its radius 55 (the star was NOT halved).
    assert.deepEqual(OLD_BALL_REST, [0, 150, -80]);
    assert.deepEqual(BLUE_STAR_POS, OLD_BALL_REST);
    assert.equal(BLUE_STAR_RADIUS, 55);
  });

  it('plate sits directly above the ball, the mirror of the original arrangement', () => {
    // Same x/z as the ball rest; 32.5 above the ball centre — the
    // mirror of the original (plate 60 BELOW the ball centre: plate
    // y=90, ball rest y=150). The plate-to-centre distance follows
    // the halved ball: centre + radius + 5.
    assert.equal(PLATE_POS[0], BALL_REST[0], 'plate x matches ball x');
    assert.equal(PLATE_POS[2], BALL_REST[2], 'plate z matches ball z');
    assert.equal(PLATE_POS[1] - BALL_REST[1], 32.5, 'plate 32.5 above ball centre');
    // The ball's top is y=62.5; the plate sits 5 above it.
    assert.equal(PLATE_POS[1] - (BALL_REST[1] + BALL_RADIUS), 5, 'plate 5 above ball top');
    // The plate is a marker resting against the ball: its bottom edge
    // (17 tall, so 8.5 below its centre) dips 3.5 into the ball's top.
    assert.equal(PLATE_POS[1] - 8.5 - (BALL_REST[1] + BALL_RADIUS), -3.5);
  });

  it('blue star floats 5 above where the plate used to be', () => {
    // Star bottom (150 - 55 = 95) sits 5 above the old plate height (90).
    assert.equal(BLUE_STAR_POS[1] - BLUE_STAR_RADIUS, 95);
  });

  it('ball rest sits on ring 1, on the ring plane, same direction as the ring-2 spot', () => {
    // Ring 1 radius 491.4 (whole-unit rounding puts the rest at 491.43).
    approx(hubRadial(BALL_REST), hubOrbitRingRadius(1), 1, 'ball radial');
    assert.equal(BALL_REST[1], 35, 'ball y is the ring plane (ORBIT_CENTER.y)');
    // Direction kept from the ring-2 spot ([-501, 35, -926]): slot 2
    // (-120°), unit (-0.5, -0.8669) from the hub axis.
    approx(BALL_REST[0] / hubRadial(BALL_REST), -0.4985, 0.001, 'ball dir x');
    approx((BALL_REST[2] + 80) / hubRadial(BALL_REST), -0.8669, 0.001, 'ball dir z');
    // Clear of the belt's rocks (the ball moved much closer to the
    // belt than its old 493.31 — still clear by ~49).
    assert.ok(asteroidBeltClearance(BALL_REST, BALL_RADIUS) > 40, 'ball-belt clearance');
  });

  it('scoreboard sits beside the ball, on the right as approached from the hub', () => {
    // Board-ball distance 90.05 > ball radius 27.5 + board half-width 22:
    // the board clears the ball's silhouette by ~40.
    const d = dist3(BALL_REST, SCOREBOARD_POS);
    assert.ok(d > 27.5 + 22, `board-ball distance ${d} must clear the ball`);
    // The offset is perpendicular to the radial (dot ≈ 0): beside
    // the ball, never in front of it.
    const ux = BALL_REST[0] / hubRadial(BALL_REST);
    const uz = (BALL_REST[2] + 80) / hubRadial(BALL_REST);
    const dot = ((SCOREBOARD_POS[0] - BALL_REST[0]) * ux + (SCOREBOARD_POS[2] - BALL_REST[2]) * uz) / d;
    approx(dot, 0, 0.01, 'board offset perpendicular to radial');
    // On the right side as approached from the hub (tangent (0.87, -0.50)).
    const tx = -uz;
    const tz = ux;
    const side = (SCOREBOARD_POS[0] - BALL_REST[0]) * tx + (SCOREBOARD_POS[2] - BALL_REST[2]) * tz;
    assert.ok(side > 0, `board side ${side} should be the right-hand tangent`);
    // Same height as the ball centre (the ring plane).
    assert.equal(SCOREBOARD_POS[1], BALL_REST[1], 'board y matches ball y');
  });
});

describe('plate viewpoint (camera after a flight ends)', () => {
  it('pins the viewpoint and lookAt', () => {
    assert.deepEqual(PLATE_VIEW_POS, [-178, 87.5, -389]);
    assert.deepEqual(PLATE_VIEW_LOOKAT, [-232, 37.5, -513]);
  });

  it('viewpoint sits 135 hub-ward of the plate + 20 up', () => {
    // Inward radial (plate -> hub axis) is (0.4985, 0.8669); the
    // camera is 135 along it from the plate, 20 above the plate.
    const dx = PLATE_VIEW_POS[0] - PLATE_POS[0];
    const dz = PLATE_VIEW_POS[2] - PLATE_POS[2];
    approx(Math.hypot(dx, dz), 135, 1, 'view horizontal offset');
    assert.equal(PLATE_VIEW_POS[1] - PLATE_POS[1], 20, 'view 20 above plate');
    // The offset points hub-ward: toward the axis, not away.
    assert.ok(dx > 0 && dz > 0, 'view offset is hub-ward (+x, +z from the plate)');
    // LookAt is 30 below the plate, 15 to the viewer's right.
    assert.equal(PLATE_VIEW_LOOKAT[1] - PLATE_POS[1], -30, 'lookAt 30 below plate');
    const lx = PLATE_VIEW_LOOKAT[0] - PLATE_POS[0];
    const lz = PLATE_VIEW_LOOKAT[2] - PLATE_POS[2];
    approx(Math.hypot(lx, lz), 15, 1, 'lookAt 15 sideways of plate');
  });

  it('frames plate above centre, ball below centre, board ~26° off-axis', () => {
    // The ball hangs BELOW the plate now, so the framing flips from
    // the original (plate 14° below / ball 14° above): plate ~13°
    // above centre, ball ~6° below (the halved ball reads smaller
    // from the closer viewpoint), board ~26° off-axis — all inside
    // the 26° vertical half-FOV.
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const norm = (a) => {
      const l = Math.hypot(...a);
      return a.map((v) => v / l);
    };
    const ang = (a, b) => {
      const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      return (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI;
    };
    const lookDir = norm(sub(PLATE_VIEW_LOOKAT, PLATE_VIEW_POS));
    const plateDir = norm(sub(PLATE_POS, PLATE_VIEW_POS));
    const ballDir = norm(sub(BALL_REST, PLATE_VIEW_POS));
    const boardDir = norm(sub(SCOREBOARD_POS, PLATE_VIEW_POS));
    approx(ang(lookDir, plateDir), 13.3, 0.5, 'plate off-axis');
    assert.ok(plateDir[1] > lookDir[1], 'plate reads above centre');
    approx(ang(lookDir, ballDir), 5.9, 0.5, 'ball off-axis');
    assert.ok(ballDir[1] < lookDir[1], 'ball reads below centre');
    approx(ang(lookDir, boardDir), 26.0, 0.5, 'board off-axis');
    // The viewpoint itself clears the ball and the board.
    assert.ok(dist3(PLATE_VIEW_POS, BALL_REST) > BALL_RADIUS + 50, 'view clears ball');
    assert.ok(dist3(PLATE_VIEW_POS, SCOREBOARD_POS) > 100, 'view clears board');
  });
});

describe('Earth clearance', () => {
  it('plate surface clears Earth by ~446.01', () => {
    approx(earthSurfaceClearance(PLATE_POS), 446.01, 0.01, 'plate-earth');
  });

  it('ball surface clears Earth by ~413.21', () => {
    approx(earthSurfaceClearance(BALL_REST, BALL_RADIUS), 413.21, 0.01, 'ball-earth');
  });

  it('blue star surface clears Earth by 70 (180 - 55 - 55)', () => {
    approx(earthSurfaceClearance(BLUE_STAR_POS, BLUE_STAR_RADIUS), 70, 1e-9, 'star-earth');
  });

  it('scoreboard clears Earth by ~448.94', () => {
    approx(earthSurfaceClearance(SCOREBOARD_POS), 448.94, 0.01, 'scoreboard-earth');
  });
});

describe('god-planet ring (1965.6)', () => {
  it('star sits 1965.6 clear of the god-planet ring; plate sits ~1474.17 clear', () => {
    approx(satelliteLaneClearance(BLUE_STAR_POS), 1965.6, 1e-9, 'star-lane');
    approx(satelliteLaneClearance(PLATE_POS), 1474.17, 0.01, 'plate-lane');
  });

  it('ball sits ~1474.17 clear of the god-planet ring', () => {
    approx(satelliteLaneClearance(BALL_REST), 1474.17, 0.01, 'ball-lane');
  });

  it('scoreboard sits ~1465.87 clear of the god-planet ring', () => {
    approx(satelliteLaneClearance(SCOREBOARD_POS), 1465.87, 0.01, 'scoreboard-lane');
  });
});

describe('tower ring (982.8, box half-side 16.768)', () => {
  it('star sits ~966.03 clear of the nearest tower box face; plate ~474.60', () => {
    approx(towerRingClearance(BLUE_STAR_POS), 982.8 - 16.768, 1e-9, 'star-tower');
    approx(towerRingClearance(PLATE_POS), 474.6, 0.01, 'plate-tower');
  });

  it('ball sits ~474.60 clear of the nearest tower box face', () => {
    approx(towerRingClearance(BALL_REST), 474.6, 0.01, 'ball-tower');
  });

  it('scoreboard sits ~466.30 clear of the tower ring face', () => {
    approx(towerRingClearance(SCOREBOARD_POS), 466.3, 0.01, 'scoreboard-tower');
  });

  it('nearest tower centre is further than the ring clearance for each piece', () => {
    for (const pos of [PLATE_POS, BALL_REST, SCOREBOARD_POS, BLUE_STAR_POS]) {
      assert.ok(nearestTowerCentreDistance(pos) > towerRingClearance(pos));
      assert.ok(nearestTowerCentreDistance(pos) > 80, `nearest tower ${nearestTowerCentreDistance(pos)}`);
    }
  });
});

describe('asteroid belt (centre -80, 25, -420, radius 110)', () => {
  it('ball clears the belt by ~48.84', () => {
    approx(asteroidBeltClearance(BALL_REST, BALL_RADIUS), 48.84, 0.01, 'ball-belt');
  });

  it('plate, scoreboard and star clear the belt', () => {
    approx(asteroidBeltClearance(PLATE_POS), 80.86, 0.01, 'plate-belt');
    approx(asteroidBeltClearance(SCOREBOARD_POS), 47.58, 0.01, 'scoreboard-belt');
    approx(asteroidBeltClearance(BLUE_STAR_POS, BLUE_STAR_RADIUS), 205.98, 0.01, 'star-belt');
  });
});

describe('placementClearances / isPlacementClear', () => {
  it('every piece clears Earth, lanes, towers and belt', () => {
    const c = placementClearances();
    for (const key of ['plate', 'ball', 'scoreboard', 'star']) {
      assert.ok(c[key].earth > 0, `${key} earth ${c[key].earth}`);
      assert.ok(c[key].satelliteLane > 0, `${key} lane ${c[key].satelliteLane}`);
      assert.ok(c[key].towerRing > 0, `${key} tower ${c[key].towerRing}`);
      assert.ok(c[key].belt > 0, `${key} belt ${c[key].belt}`);
    }
    assert.equal(isPlacementClear(c), true);
  });

  it('a piece inside Earth fails the gate', () => {
    const bad = placementClearances();
    bad.ball = clearancesFor([0, -30, -80], BALL_RADIUS); // ball centre inside Earth
    assert.equal(isPlacementClear(bad), false);
  });

  it('a piece inside the belt fails the gate', () => {
    const bad = placementClearances();
    bad.ball = clearancesFor([-80, 25, -420], BALL_RADIUS); // ball centre in the belt
    assert.equal(isPlacementClear(bad), false);
  });

  it('hubRadial measures from the hub axis', () => {
    approx(hubRadial(PLATE_POS), Math.sqrt(245 * 245 + 426 * 426), 1e-9, 'plate radial');
    approx(hubRadial(SCOREBOARD_POS), Math.sqrt(167 * 167 + 471 * 471), 1e-9, 'scoreboard radial');
    approx(hubRadial(BALL_REST), Math.sqrt(245 * 245 + 426 * 426), 1e-9, 'ball radial');
  });
});
