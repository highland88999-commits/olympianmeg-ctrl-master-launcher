// lib/blade-runner/textures.js — Blade Runner photo textures (Merlin, Dec 6, 2026).
//
// Pure, node-safe: the scene and the tests share these numbers. No
// three.js here — only registries + deterministic assignment. The
// canvas/TextureLoader mounting lives in app/blade-runner/world3d.js.
//
// Merlin sent his own textures in batches, three sets of 50 each:
//   WRAPS — tall panels BETWEEN the windows on building faces.
//     50 received (batches 1–13 — SET COMPLETE).
//   RUINS — flat wrappable surfaces on the wasteland objects.
//     44 received (batches 1–12: metal/concrete/posters/rubble,
//     posters-wall/pipes-wall, brick/grate/pitted/wires,
//     windows/mesh/brick-wall/peeling, ramen-wall/corrugated/
//     glass-concrete/charred-wood, rebel/scaffold/outland/
//     glass-blocks, ramen-poster/marble/copper/wallpaper-floral,
//     plaster/corrugated-rusted/white-paint/scorched-door,
//     mossy-stone/weathered-wood/steel-plates/silver-panels,
//     frost-glass/rusted-mesh/torn-tapestry/mud-bricks,
//     teal-paint/bark/brass/peeling-white,
//     cracked-concrete/corrugated-sheets).
//     + 6 slots the other Muse counted but that never reached this
//     tree — filled HERE (ADDITION 26, Merlin's order Dec 6 ~23:25):
//     6 new ruin textures generated in this tree, in the received
//     family's style (Blade Runner style guide + the 44 received
//     ruins), each marked generated in the catalog. Set now 50/50.
//     The batch-4 files arrived with the wraps/ruins
//     lists crossed in the brief: the files listed as wraps batch 5
//     are the ruin batch 4 textures (windows/mesh/brick-wall/
//     peeling) and vice versa (scorpion/pagoda/owl/wave are wraps).
//     Identified by content, per the brief — the screenshots
//     embedded in each set confirm it ("Next four ruin textures"
//     in the wraps-5 set, "Next four wraps" in the ruin-4 set).
//     The batch-4 ruin names follow the visible content: the
//     brief's "shutter graffiti / peeling wallpaper / rebar
//     concrete / cracked tiles" do not match these four images
//     (broken windows, rusted mesh, mossy brick, peeling plaster).
//   PROJECTIONS — bright neon on pure black, THROWN onto surfaces.
//     50 received (batches 1–13 — SET COMPLETE). Each sheet counts
//     as ONE graphic — sheets are never split into tiles.
// Plus two singletons outside the sets of 50: the STREET photo
// (city street ground surface) and two FLOOR extras (mosaic + ash —
// wasteland ground surfaces, not ruin-object wraps).
// Plus a fourth set, now COMPLETE: TRAIN-CAR WRAPS, 24 total —
// tall panels on the train car sides between the windows (24
// received, batches 1–6), then 3 dark track graphics for the
// elevated rail rings and 1 graphic for Merlin's car (the
// spinner's top deck) — all received Dec 6 ~21:52–21:55.
// Placement rules (Merlin, Dec 6 ~21:53 + ~21:55) live below:
// the HALF-BUILDING BLEND RULE (wrap half a face in one graphic,
// blend into the next on the other half, soft blend band at the
// seam; stretch where the proportions allow, mirror where it
// would smear) and the HOLO MOTION RULE (projections scroll like
// the Hermes floor graphic, horizontal or vertical per graphic).
//
// A new batch drops into the registry list only: the assignment
// functions below index the lists, so no scene code changes when
// batch 5 lands. The ruin slots are all filled now (44 received +
// 6 generated here) — the wiring distributes over all 50 textures.
// RUIN RECONCILIATION (md5-verified, Dec 6 ~21:45): the other
// Muse's count says 50 of 50, but only 44 distinct ruin files
// ever reached this tree (0 duplicate md5s in the whole tree).
// The count jumped 4→6 and 12→16 with no files received — 6
// unseen slots, held empty (null) above. The ruin set was 44 of
// 50 by md5, NOT 50. ~/workspace/blade-runner-graffiti/ does NOT
// exist on this machine, so the other Muse's "Everything's in
// ~/workspace/blade-runner-graffiti/" cannot be reconciled against
// anything here. The final-batch screenshot also claims "the 4
// floor extras" — only 2 were ever received (mosaic + ash).
// RESOLVED (ADDITION 26, Dec 6 ~23:25, Merlin's order): the 6
// missing slots were filled HERE by image generation, in the
// received family's style — NOT by files from the other Muse.
// The 6 are marked generated in the catalog. The ruin set is
// now 50 of 50 by md5: 44 received + 6 generated, 0 duplicates.

import { BLADE_RUNNER_SEED, TRAIN_CARS, hashSeed, mulberry32 } from './world.js';
import { facePoint } from './wraps.js';

// Every set runs to 50. The registry lists below hold what has
// arrived; the remaining slots are future batches, not gaps to fill
// by inventing art.
export const BLADE_RUNNER_TEXTURE_SET_TOTAL = 50;

// --- wrap panels (tall, between the windows) ------------------------------

export const WRAP_TEXTURE_IDS = [
  'blade-runner-wrap-runner',
  'blade-runner-wrap-geisha',
  'blade-runner-wrap-skull',
  'blade-runner-wrap-kobayashi',
  'blade-runner-wrap-koi',
  'blade-runner-wrap-torii',
  'blade-runner-wrap-cyborg',
  'blade-runner-wrap-dragon',
  'blade-runner-wrap-phoenix',
  'blade-runner-wrap-tiger',
  'blade-runner-wrap-signs',
  'blade-runner-wrap-moth',
  'blade-runner-wrap-wolf',
  'blade-runner-wrap-ramen',
  'blade-runner-wrap-jellyfish',
  'blade-runner-wrap-snake',
  'blade-runner-wrap-scorpion',
  'blade-runner-wrap-pagoda',
  'blade-runner-wrap-owl',
  'blade-runner-wrap-wave',
  'blade-runner-wrap-crane',
  'blade-runner-wrap-ramen-market',
  'blade-runner-wrap-mountain',
  'blade-runner-wrap-spider',
  'blade-runner-wrap-fox',
  'blade-runner-wrap-tram',
  'blade-runner-wrap-octopus',
  'blade-runner-wrap-bamboo',
  'blade-runner-wrap-lion',
  'blade-runner-wrap-izakaya',
  'blade-runner-wrap-fireflies',
  'blade-runner-wrap-samurai',
  'blade-runner-wrap-bear',
  'blade-runner-wrap-bridge',
  'blade-runner-wrap-cherry-tree',
  'blade-runner-wrap-surf-rider',
  'blade-runner-wrap-panther',
  'blade-runner-wrap-tea-house',
  'blade-runner-wrap-harbor',
  'blade-runner-wrap-sea-turtle',
  'blade-runner-wrap-owl-diving',
  'blade-runner-wrap-ferris-wheel',
  'blade-runner-wrap-seahorse',
  'blade-runner-wrap-alley-cat',
  'blade-runner-wrap-leopard',
  'blade-runner-wrap-gondola',
  'blade-runner-wrap-mantis',
  'blade-runner-wrap-windmill',
  'blade-runner-wrap-hummingbird',
  'blade-runner-wrap-bookshop',
];

// One panel per building, 10 m tall, centred 12 m up the face —
// street-level art, readable from the street. It sits 0.28 m proud:
// in front of the lit-window wrap plane (0.22), behind the lit
// windows (0.32) and signs (0.35), so a window landing on the panel
// reads as a lit window in front of the mural, never hidden by it.
export const WRAP_PANEL_H = 10;
export const WRAP_PANEL_Y = 12;
export const WRAP_PANEL_OFFSET = 0.28;

// HALF-BUILDING BLEND RULE (Merlin, Dec 6 ~21:53): wrap half a
// building in one graphic, then blend it into another graphic on
// the other half of that building / on the adjacent building, with
// a soft blend band at the seam — so the graphics read as one
// continuous mural flowing across faces and across the gap between
// buildings, not as isolated posters. The blend band hides the
// hard cut. The band is a 0.6 m vertical strip at the face centre
// (the seam between the two halves), 0.31 m proud — just in front
// of the panels — with a gradient alpha that fades to nothing at
// both edges. Across the gap, the flow is the ordering: the right
// half of one building and the left half of the next are
// consecutive wraps in the city's slice, so the mural runs down
// the street (there is no surface in the gap to band).
export const WRAP_BLEND_BAND_W = 0.6;
export const WRAP_BLEND_BAND_OFFSET = 0.31;

// STRETCH vs MIRROR (Merlin, Dec 6 ~21:53): stretch the graphic
// to fit the face where the proportions allow (stretching is the
// default texture mapping — it just scales to the face). Where
// stretching would smear the graphic — wide face vs tall panel,
// especially text-heavy graphics — fall back to the standing
// mirror rule instead. Pick per graphic/face, by ratio: stretch
// while the face is within 2x of the art's natural width at panel
// height; past that, mirror-tile the art across the face at ~its
// natural width, so nothing smears. A ratio under 0.5 (a face
// narrower than half the art) also falls back to mirror with a
// single tile — a squeeze that far distorts the text as badly
// as a stretch.
export function wrapBlendMode(naturalW, faceW) {
  const ratio = faceW / naturalW;
  if (ratio >= 0.5 && ratio <= 2) return { mode: 'stretch', repeat: 1 };
  return { mode: 'mirror', repeat: Math.max(1, Math.round(ratio)) };
}

/** Panel plane size for a texture of the given aspect: height fixed,
 *  width follows the art so nothing stretches (1:2 art reads 5 m
 *  wide, 1:3 art reads ~3.3 m wide). */
export function wrapPanelSize(aspectW, aspectH) {
  const w = (WRAP_PANEL_H * aspectW) / aspectH;
  return { w, h: WRAP_PANEL_H };
}

// Panels DIVIDE between the three cities (Merlin, Dec 6 ~21:46):
// each wrap belongs to exactly one city (50 wraps over 3 cities:
// 17 / 17 / 16), so the art is divvied up — not repeated everywhere,
// not concentrated in one city. The panel hangs on the face OPPOSITE
// the building's main sign, so sign and panel never collide. The
// tallest building's -z face wears the hero holo at offset 0.6, so
// a panel there would hide behind it — it takes face 1 instead.
// HALF-BUILDING BLEND: each face wears TWO half-panels — the left
// half (half 0) and the right half (half 1), each half the face
// wide, centred on its half (along ∓halfW/2) — wearing consecutive
// wraps from the city's slice, so the mural flows across the face
// and, building to building, down the street. The scene picks
// stretch vs mirror per half via wrapBlendMode, and mounts a
// blend band (makeWrapBlendBands) at the seam between them.
export function makeWrapPanels(city, cityIndex = 0, cityCount = 3) {
  const mine = WRAP_TEXTURE_IDS.filter((_, i) => i % cityCount === cityIndex % cityCount);
  const panels = [];
  city.buildings.forEach((b, bi) => {
    let face = (b.signFace + 2) % 4;
    if (city.tallest && b.id === city.tallest.id && face === 0) face = 1;
    const faceW = face === 0 || face === 1 ? b.w : b.d;
    const halfW = faceW / 2;
    [0, 1].forEach((half) => {
      panels.push({
        id: `${b.id}-${half}`,
        buildingIndex: bi,
        textureId: mine[(2 * bi + half) % mine.length],
        face,
        half,
        along: half === 0 ? -halfW / 2 : halfW / 2,
        width: halfW,
      });
    });
  });
  return panels;
}

// One blend band per building: the soft seam-hider between its two
// half-panels, at the face centre (along 0), on the same face as
// the panels.
export function makeWrapBlendBands(city) {
  return city.buildings.map((b) => {
    let face = (b.signFace + 2) % 4;
    if (city.tallest && b.id === city.tallest.id && face === 0) face = 1;
    return { id: b.id, face, along: 0 };
  });
}

// --- ruin-object wraps ------------------------------------------------------

export const RUIN_TEXTURE_IDS = [
  'blade-runner-ruin-metal',
  'blade-runner-ruin-concrete',
  'blade-runner-ruin-posters',
  'blade-runner-ruin-rubble',
  'blade-runner-ruin-posters-wall',
  'blade-runner-ruin-pipes-wall',
  'blade-runner-ruin-brick',
  'blade-runner-ruin-grate',
  'blade-runner-ruin-pitted',
  'blade-runner-ruin-wires',
  'blade-runner-ruin-windows',
  'blade-runner-ruin-mesh',
  'blade-runner-ruin-brick-wall',
  'blade-runner-ruin-peeling',
  'blade-runner-ruin-ramen-wall',
  'blade-runner-ruin-corrugated',
  'blade-runner-ruin-glass-concrete',
  'blade-runner-ruin-charred-wood',
  'blade-runner-ruin-rebel',
  'blade-runner-ruin-scaffold',
  'blade-runner-ruin-outland',
  'blade-runner-ruin-glass-blocks',
  'blade-runner-ruin-ramen-poster',
  'blade-runner-ruin-marble',
  'blade-runner-ruin-copper',
  'blade-runner-ruin-wallpaper-floral',
  'blade-runner-ruin-plaster',
  'blade-runner-ruin-corrugated-rusted',
  'blade-runner-ruin-white-paint',
  'blade-runner-ruin-scorched-door',
  'blade-runner-ruin-mossy-stone',
  'blade-runner-ruin-weathered-wood',
  'blade-runner-ruin-steel-plates',
  'blade-runner-ruin-silver-panels',
  'blade-runner-ruin-frost-glass',
  'blade-runner-ruin-rusted-mesh',
  'blade-runner-ruin-torn-tapestry',
  'blade-runner-ruin-mud-bricks',
  'blade-runner-ruin-teal-paint',
  'blade-runner-ruin-bark',
  'blade-runner-ruin-brass',
  'blade-runner-ruin-peeling-white',
  'blade-runner-ruin-cracked-concrete',
  'blade-runner-ruin-corrugated-sheets',
  // ADDITION 26 — the 6 missing slots, generated in this tree
  // (Merlin's order, Dec 6 ~23:25). Slots 44–49.
  'blade-runner-ruin-neon-sign',
  'blade-runner-ruin-rusted-door',
  'blade-runner-ruin-broken-tiles',
  'blade-runner-ruin-rebar-pillars',
  'blade-runner-ruin-torn-billboard',
  'blade-runner-ruin-vent-glow',
];

// The ruin registry holds 50 slots: the 44 received textures plus
// the 6 generated here (ADDITION 26) that fill slots 44–49. No
// empty slots remain — every slot holds a real texture, and
// ruinTextureForIndex distributes over all 50.
export const RUIN_TEXTURE_SLOTS = [
  ...RUIN_TEXTURE_IDS,
];

/** Deterministic ruin wrap for the ruin at index i: round-robin over
 *  all 50 textures, so every one is in use across the 96 ruins. */
export function ruinTextureForIndex(i) {
  return RUIN_TEXTURE_IDS[i % RUIN_TEXTURE_IDS.length];
}

// --- projections (thrown light) ---------------------------------------------

export const PROJECTION_TEXTURE_IDS = [
  'blade-runner-proj-omega',
  'blade-runner-proj-kanji',
  'blade-runner-proj-geisha',
  'blade-runner-proj-skyline',
  'blade-runner-proj-samurai',
  'blade-runner-proj-spaceship',
  'blade-runner-proj-eyes',
  'blade-runner-proj-umbrellas',
  'blade-runner-proj-blossom',
  'blade-runner-proj-hands',
  'blade-runner-proj-pyramids',
  'blade-runner-proj-orbs',
  'blade-runner-proj-bonsai',
  'blade-runner-proj-raven',
  'blade-runner-proj-lotus',
  'blade-runner-proj-clock',
  'blade-runner-proj-butterfly',
  'blade-runner-proj-dna',
  'blade-runner-proj-rose',
  'blade-runner-proj-city-map',
  'blade-runner-proj-dragonflies',
  'blade-runner-proj-portal-walker',
  'blade-runner-proj-hourglass',
  'blade-runner-proj-lightning',
  'blade-runner-proj-peacock',
  'blade-runner-proj-knight',
  'blade-runner-proj-compass',
  'blade-runner-proj-volcano',
  'blade-runner-proj-phoenix',
  'blade-runner-proj-pyramid-eye',
  'blade-runner-proj-anchors',
  'blade-runner-proj-vortex',
  'blade-runner-proj-stag',
  'blade-runner-proj-gears',
  'blade-runner-proj-waterfall',
  'blade-runner-proj-crown',
  'blade-runner-proj-eagle',
  'blade-runner-proj-solar-systems',
  'blade-runner-proj-comets',
  'blade-runner-proj-trees',
  'blade-runner-proj-whales',
  'blade-runner-proj-key',
  'blade-runner-proj-moons',
  'blade-runner-proj-sword',
  'blade-runner-proj-cobras',
  'blade-runner-proj-atom',
  'blade-runner-proj-starburst',
  'blade-runner-proj-oni-mask',
  'blade-runner-proj-mermaid',
  'blade-runner-proj-dragons',
];

// HOLO MOTION RULE (Merlin, Dec 6 ~21:55): the projections MOVE
// like the floor graphic in Hermes' — animated/scrolling motion,
// in the logical direction for each graphic: horizontal where the
// graphic reads left-to-right, vertical where it reads
// top-to-bottom. Mirrored, per the standing wrap rule. The
// direction is read off the art's aspect — wide art reads
// left-to-right, tall art top-to-bottom, square reads
// left-to-right — and the scene scrolls the texture offset at
// PROJECTION_SCROLL_RATE, the same offset-scroll the Hermes floor
// and the Fortress beacon wraps use.
export const PROJECTION_SCROLL_RATE = 0.03;
// PLAN §18: only ONE projection graphic at a time, cycling through
// the set every PROJECTION_CYCLE_S — the plan does not specify the
// duration; 20 s is the coordinator's choice, recorded here.
export const PROJECTION_CYCLE_S = 20;
export function projectionScrollDir(width, height) {
  return height > width ? 'vertical' : 'horizontal';
}

// A projection is a plane of bright neon on pure black, thrown onto
// a tall building face by a rooftop projector on a neighbouring
// building, with a visible beam between them. The graphic is
// additive in the scene, so the black reads as transparent and the
// neon reads as light thrown on the facade — the holo rule, applied
// to Merlin's sheets. The plane sits 0.45 m proud: in front of the
// signs (0.35), behind the hero holo (0.6).
export const PROJECTION_H = 14;
export const PROJECTION_OFFSET = 0.45;

/** Projection plane size for a texture of the given aspect on a face
 *  of the given width: height 14 m, width follows the art, shrunk
 *  to fit the face with 1 m clear at each end. */
export function projectionPlaneSize(aspectW, aspectH, faceW) {
  let w = (PROJECTION_H * aspectW) / aspectH;
  let h = PROJECTION_H;
  const maxW = Math.max(2, faceW - 2);
  if (w > maxW) {
    w = maxW;
    h = (w * aspectH) / aspectW;
  }
  return { w, h };
}

// Outward normal of a face, in (x, z): face 0 = -z, 1 = +z, 2 = -x, 3 = +x.
function faceNormal(face) {
  if (face === 0) return { nx: 0, nz: -1 };
  if (face === 1) return { nx: 0, nz: 1 };
  if (face === 2) return { nx: -1, nz: 0 };
  return { nx: 1, nz: 0 };
}

// Projections distribute round-robin over the cities by global
// index (50 graphics over 3 cities: 17 / 17 / 16), so every city
// throws several graphics and every graphic is thrown somewhere.
// Each projection picks a distinct tall (h >= 60 m) target building
// in its city — never the tallest, which wears the hero holo — and
// a rooftop projector on the nearest neighbouring building across
// the street, so the beam is real geometry, not a floating plane.
export function makeProjections(cities, seed = BLADE_RUNNER_SEED) {
  const specs = [];
  cities.forEach((city, ci) => {
    const mine = PROJECTION_TEXTURE_IDS.filter((_, i) => i % cities.length === ci);
    if (mine.length === 0) return;
    const rng = mulberry32(hashSeed(`${seed}-${city.key}-PROJECTIONS`));
    const tall = city.buildings.filter((b) => b.h >= 60 && (!city.tallest || b.id !== city.tallest.id));
    // Seeded shuffle, then take distinct targets; fall back to reuse
    // with a new face if the city ever runs short of tall towers.
    const pool = tall.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    mine.forEach((textureId, k) => {
      const target = pool.length > 0 ? pool[k % pool.length] : city.buildings[k % city.buildings.length];
      let face = Math.floor(rng() * 4);
      // The second holo hangs on the second-tallest tower's sign
      // face at offset 0.6 — a projection there would hide behind
      // it, so it takes the next face round.
      if (city.secondTallest && target.id === city.secondTallest.id && face === target.signFace) {
        face = (face + 1) % 4;
      }
      const y = Math.max(11, Math.min(target.h - 9, 18 + rng() * 24));
      const p = facePoint(target, face, PROJECTION_OFFSET, 0);
      // Projector: the nearest OTHER building to a point 45 m out
      // from the target face — across the street, on its roof.
      const n = faceNormal(face);
      const ax = target.x + n.nx * 45;
      const az = target.z + n.nz * 45;
      let projector = null;
      let bestD = Infinity;
      for (const b of city.buildings) {
        if (b.id === target.id) continue;
        const d = Math.hypot(b.x - ax, b.z - az);
        if (d < bestD) {
          bestD = d;
          projector = b;
        }
      }
      const py = projector ? Math.max(10, Math.min(projector.h - 1, y + 4)) : y + 4;
      const px = projector ? projector.x : ax;
      const pz = projector ? projector.z : az;
      const beamLength = Math.hypot(p.x - px, y - py, p.z - pz);
      specs.push({
        id: `${city.key}-proj-${k}`,
        textureId,
        city: city.key,
        targetId: target.id,
        face,
        y,
        plane: { x: p.x, z: p.z, ry: p.ry },
        projector: { x: px, y: py, z: pz },
        beamLength,
      });
    });
  });
  return specs;
}

// --- singletons -------------------------------------------------------------

export const STREET_TEXTURE_ID = 'blade-runner-street-oil';

// Floor extras: wasteland ground surfaces, NOT ruin-object wraps —
// they sit outside the ruin 50, with the street texture (the city
// street surface) as the other ground domain.
export const FLOOR_TEXTURE_IDS = [
  'blade-runner-floor-mosaic',
  'blade-runner-floor-ash',
];

// --- train-car wraps --------------------------------------------------------
// Merlin, Dec 6 ~21:48–21:52: 24 textures to wrap around train
// cars between windows — SET COMPLETE (batches 1–6:
// locomotive/signal-tower/platform/route-map,
// bridge/ticket-booth/railyard/conductor,
// steam-locomotive/neon-tunnel/level-crossing/cargo-crane,
// bullet/ramen-shop/switchyard/sleeper,
// nexus-77/departures/viaduct/clock-tower,
// depot-12/tunnel-portal/drive-wheels/monorail).
export const TRAIN_CAR_WRAP_TOTAL = 24;

export const TRAIN_CAR_WRAP_TEXTURE_IDS = [
  'blade-runner-train-locomotive',
  'blade-runner-train-signal-tower',
  'blade-runner-train-platform',
  'blade-runner-train-route-map',
  'blade-runner-train-bridge',
  'blade-runner-train-ticket-booth',
  'blade-runner-train-railyard',
  'blade-runner-train-conductor',
  'blade-runner-train-steam-locomotive',
  'blade-runner-train-neon-tunnel',
  'blade-runner-train-level-crossing',
  'blade-runner-train-cargo-crane',
  'blade-runner-train-bullet',
  'blade-runner-train-ramen-shop',
  'blade-runner-train-switchyard',
  'blade-runner-train-sleeper',
  'blade-runner-train-nexus-77',
  'blade-runner-train-departures',
  'blade-runner-train-viaduct',
  'blade-runner-train-clock-tower',
  'blade-runner-train-depot-12',
  'blade-runner-train-tunnel-portal',
  'blade-runner-train-drive-wheels',
  'blade-runner-train-monorail',
];

// A train car is 4.4 m wide x 3.4 m high x 11 m long (world.js).
// HALF-CAR BLEND (Merlin, Dec 6 ~21:53 — same concept as the
// buildings): half a car in one graphic, blending into the next
// half along the car's length, same stretch-preferred /
// mirror-fallback rule. Each side wears TWO half-panels, each
// 5.5 m long (half the car) and 2.8 m tall — inside the car height
// with room top and bottom — centred at z ∓2.75, wearing
// consecutive wraps, with a blend band at the car's midpoint
// (z = 0, trainCarBlendBandsForCity) hiding the seam. Offset
// 0.08 m proud of the body face (half-width 2.2 m) clears the neon
// stripe band (half-width 2.25 m). At 2.8 m tall the art's natural
// width is 1.4 m (1:2) or ~0.93 m (1:3) against a 5.5 m half — a
// ~4–6x stretch — so the train halves almost always take the
// mirror fallback (wrapBlendMode): the art tiles mirrored across
// the half instead of smearing.
export const TRAIN_CAR_PANEL_H = 2.8;
export const TRAIN_CAR_PANEL_OFFSET = 0.08;
export const TRAIN_CAR_HALF_W = 5.5;
export const TRAIN_CAR_PANEL_Z = 2.75;
export const TRAIN_CAR_BLEND_BAND_W = 0.3;
export const TRAIN_CAR_BLEND_BAND_OFFSET = 0.10;

export function trainCarPanelSize(aspectW, aspectH) {
  const w = (TRAIN_CAR_PANEL_H * aspectW) / aspectH;
  return { w, h: TRAIN_CAR_PANEL_H };
}

// Panels for one city's train: 3 cars x 2 sides x 2 halves = 12
// slots per city, 36 across the world. Assignment is round-robin
// by GLOBAL half index, so all 24 wraps are in use — a new batch
// would drop into the registry list only. side is +1 (the +x face)
// or -1 (the -x face); z is the half's centre along the 11 m car.
export function trainCarPanelsForCity(cityIndex) {
  const panels = [];
  for (let car = 0; car < TRAIN_CARS; car++) {
    for (let side = 0; side < 2; side++) {
      for (let half = 0; half < 2; half++) {
        const globalHalf = ((cityIndex * TRAIN_CARS) + car) * 4 + side * 2 + half;
        panels.push({
          car,
          side: side === 0 ? 1 : -1,
          half,
          z: half === 0 ? -TRAIN_CAR_PANEL_Z : TRAIN_CAR_PANEL_Z,
          width: TRAIN_CAR_HALF_W,
          textureId: TRAIN_CAR_WRAP_TEXTURE_IDS[globalHalf % TRAIN_CAR_WRAP_TEXTURE_IDS.length],
        });
      }
    }
  }
  return panels;
}

// One blend band per car side: the soft seam-hider at the car's
// midpoint between its two half-panels. 6 per city (3 cars x 2 sides).
export function trainCarBlendBandsForCity(cityIndex) {
  const bands = [];
  for (let car = 0; car < TRAIN_CARS; car++) {
    for (let side = 0; side < 2; side++) {
      bands.push({ car, side: side === 0 ? 1 : -1 });
    }
  }
  return bands;
}

// --- track graphics + Merlin's car ------------------------------------------
// Merlin, Dec 6 ~21:55: 3 dark plain graphics to wrap around the
// tracks, 1 graphic to wrap around his car — the whole train
// commission, complete. Each track file shows three panels side by
// side; each counts as ONE graphic (3 total), never three each.
// The rail ring is one per city, so the three graphics divvy one
// per city (asphalt / rails / gravel). His car is the spinner —
// the flyable craft he rides — and the dragon wraps its top deck:
// the deck is 2.2 m wide x 4.6 m long and the dragon is 1:2
// portrait, so at 2.2 m wide it reads 4.4 m long, a ~1.04 stretch
// ratio — the one face where the proportions allow a stretch.
// The sides (4.6 x 0.7 m) would smear the portrait art ~6.6x,
// so they stay bare per the stretch/mirror rule. The bubble
// canopy sits over the deck's middle and is transparent glass,
// so the dragon reads through it there.
export const TRACK_TEXTURE_IDS = [
  'blade-runner-track-asphalt',
  'blade-runner-track-rails',
  'blade-runner-track-gravel',
];

export const CAR_WRAP_TEXTURE_ID = 'blade-runner-car-dragon';
export const CAR_WRAP_W = 2.2;
export const CAR_WRAP_L = 4.4;
export const CAR_WRAP_OFFSET = 0.36;
