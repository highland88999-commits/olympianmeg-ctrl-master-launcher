// lib/textures/catalog.js — the texture database (Merlin, Dec 2, 2026).
//
// CHECKED before creating it: no central texture database existed.
// What the repo had was (a) public/textures/ — topic folders (babel,
// earth, gold, luge, menus, museum, nova, scratched, starblood) with
// NO index or catalog; (b) lib/vortex/wraps-manifest.js — a GENERATED
// flat list of 794 public/ images with no metadata, rebuilt by a
// script; (c) per-world textures.js modules (planet-cgi, mars2,
// skyscraper-cgi, ...) that paint procedural textures, not catalogues
// of image files. So this module IS the database: the curated catalog,
// one entry per texture Merlin sends, with a clear name + what it is
// + what it is for + its status.
//
//   Files live under public/textures/<topic>/<name>.jpg, hardlinked
//   from Merlin's originals (cp -al — the originals are never edited
//   in place, and md5 below proves each file is byte-identical to the
//   file he sent).
//   The world engine reads textures through texturePath(id) — never a
//   bare '/images/...' string in world code. lib/fortress/
//   frost-textures.js, crystal-material.js and blue-light.js all
//   resolve their paths through this catalog.
//
//   status: 'current' (in use in a world right now), 'alternate'
//   (ordered, then superseded by a later call — kept for future
//   builds), 'unassigned' (no home yet — future builds).
//
//   STANDING WRAP RULES (Dec 2 ~03:12, his words — the point is the
//   endless feel): every wrap texture is MIRRORED IN EVERY EDGE
//   (MirroredRepeatWrapping on S and T) so it tiles seamlessly with
//   no visible seams; and the LIGHT on a wrap ANIMATES so it feels
//   alive (scroll / flicker / shimmer — the motion is recorded on
//   each entry's use line and in its helper module). The blue light
//   was already mirrored; the frost floor/walls, crystals and snow
//   were switched to mirrored with the ocean wrap (Dec 2 ~03:12).
//
//   ADDING A TEXTURE (the batch Merlin sends slots in the same
//   way): 1. hardlink the file into public/textures/<topic>/ with a
//   clear name. 2. append one entry here with its id, name, file,
//   status, use, source, width, height, bytes and md5 (md5sum the
//   tree file and the original — they must match). 3. add a test in
//   tests/texture-database.test.mjs. The database stays OPEN — it is
//   not finished. Batch 1 closed Dec 2 ~03:15 ("That's all the
//   textures for now") at 14 entries; more batches will come.
//
//   GREETING GLOBES CANYON WRAPS (Dec 2 ~03:15–03:16, recorded for
//   that build): the Greeting Globes builders CREATE NEW wraps for
//   the canyon rock surfaces — new wraps, not reuses — using the
//   rock textures in this database (blue rock, granite, obsidian,
//   grey-green, sandstone) as inspiration. That is a future build's
//   work, not this round's; the rocks are here waiting for it.

export const TEXTURE_DATABASE = [
  {
    id: 'fortress-crystal-frost',
    name: 'Frost crystal wrap',
    file: '/textures/fortress/crystal-frost.jpg',
    status: 'current',
    use: 'Fortress of Solitude crystals — semi-transparent (opacity 0.85) + subtle icy-blue emissive glow (0x8fc8e8 @ 0.3)',
    source: 'Merlin, Dec 2 2026 — frosted ice, fern-like frost, ice blue, faint rainbow glints, star sparkles',
    width: 768,
    height: 1376,
    bytes: 368643,
    md5: '5e72eeb2202790a41b82b1e718068f24',
  },
  {
    id: 'fortress-frost-floor-walls',
    name: 'Frost floor/walls wrap',
    file: '/textures/fortress/frost-floor-walls.jpg',
    status: 'current',
    use: 'Fortress of Solitude floor (ice plain + crystal-floor disc) and mountain walls',
    source: 'Merlin, Dec 2 2026 — same frosted-ice look as the crystal wrap, different crop',
    width: 445,
    height: 679,
    bytes: 129625,
    md5: '61cb3e07a3612a311b764701ed1f66cf',
  },
  {
    id: 'fortress-blue-light',
    name: 'Blue light streaks',
    file: '/textures/fortress/blue-light.jpg',
    status: 'current',
    use: 'Fortress beacon (blue light pillar + inner core) — mirrored, stacked in two layers, scrolling downwards like power from the sky',
    source: 'Merlin, Dec 2 2026 — deep blue with bright cyan vertical light streaks falling like rain',
    width: 1170,
    height: 638,
    bytes: 303107,
    md5: '3c47d7b66ea5d9916cba9e98e668ec6f',
  },
  {
    id: 'fortress-snow',
    name: 'Snow',
    file: '/textures/fortress/snow.jpg',
    status: 'current',
    use: 'Fortress snow — the PEAK CAPS on all 21 mountain spires (snow on the peaks, baseline trimmed with a jagged feathered edge so no hard snowline; see lib/fortress/snow-caps.js) and the full shells over the 6 near shards. The falling flakes keep plain white points; a drift photo cannot be a flake sprite.',
    source: 'Merlin, Dec 2 2026 — white snow, soft drifts, feathery frost crystals',
    width: 1170,
    height: 638,
    bytes: 201278,
    md5: 'bae1cebd2b271bf0be4b93dd44fe3898',
  },
  {
    id: 'fortress-mountain-blue-rock',
    name: 'Blue rock mountain side',
    file: '/textures/fortress/mountain-blue-rock.jpg',
    status: 'current',
    use: 'Fortress mountain sides — the rock underneath on every spire and shard, with the snow peak caps as the ice layer over the top where they exist (portal mountains wear caps too — the caps start at 55% height, so their faces at the bottom stay clear)',
    source: 'Merlin, Dec 2 2026 — dark blue-grey layered rock with pale stone bands; final call after granite then obsidian',
    width: 1170,
    height: 653,
    bytes: 348464,
    md5: '59594af51731d692881c256da970400d',
  },
  {
    id: 'rock-granite',
    name: 'Granite mountain side',
    file: '/textures/rock/granite.jpg',
    status: 'alternate',
    use: 'Mountain sides — ordered Dec 2, superseded by obsidian a minute later, then by blue rock. Kept for future builds.',
    source: 'Merlin, Dec 2 2026 — dark layered granite rock with pale stone bands and rust-brown patches',
    width: 1170,
    height: 638,
    bytes: 405102,
    md5: 'c88bfb26c129e6b4a6d5f5db0adde94f',
  },
  {
    id: 'rock-obsidian',
    name: 'Obsidian mountain side',
    file: '/textures/rock/obsidian.jpg',
    status: 'alternate',
    use: 'Mountain sides — ordered Dec 2, superseded by blue rock a minute later. Kept for future builds.',
    source: 'Merlin, Dec 2 2026 — near-black layered rock with grey stone bands',
    width: 1170,
    height: 653,
    bytes: 287148,
    md5: 'd731273eb6e87726fbd5a2a15fdd19a6',
  },
  {
    id: 'rock-grey-green',
    name: 'Grey-green layered rock',
    file: '/textures/rock/grey-green.jpg',
    status: 'unassigned',
    use: 'No home yet — saved for future builds. NOT for the Fortress mountain sides (blue rock stands there).',
    source: 'Merlin, Dec 2 2026 — grey-green layered rock',
    width: 1170,
    height: 638,
    bytes: 412708,
    md5: '1770d5520efe75c5fa23ff05c215ce4b',
  },
  {
    id: 'rock-sandstone',
    name: 'Sandstone',
    file: '/textures/rock/sandstone.jpg',
    status: 'current',
    use: 'Sand grains in sandstorms wear the sandstone wrap — Mars 2 Thule sand + storm sand fields (sprite kind "sand", lib/particles/sprites.js) — mirrored in every edge, light animates on it so it feels alive. Use assigned Dec 2 ~03:14. Second home Dec 2 ~18:21: the Hamunaptra desert ground wears it (lib/hamunaptra/sand-texture.js, ground mesh only — the pyramids, castle, sphinx and tunnels keep the wall texture).',
    source: 'Merlin, Dec 2 2026 — golden-tan layered sandstone',
    width: 1170,
    height: 638,
    bytes: 415841,
    md5: 'bbb5a5d410118cbcf9d283b852ff5f9e',
  },
  {
    id: 'fire-flames',
    name: 'Fire flames wrap',
    file: '/textures/fire/fire.jpg',
    status: 'unassigned',
    use: 'Wrap for fire elements — semi-transparent, so the flames read and the light passes through (same calibration as the crystals: enough light through, not washed out). Motion: VERTICAL, rising — the light scrolls up 0.15 offset units/s with a ~1 Hz flicker (±12% opacity), "should make it feel alive" (see lib/textures/fire.js). Home TBD — Merlin did not name where the fire lives yet.',
    source: 'Merlin, Dec 2 2026 — orange wavy flames, wide banner',
    width: 1170,
    height: 234,
    bytes: 112582,
    md5: 'c63093071e00839a980d2b8695a8d97a',
  },
  {
    id: 'rain-drops',
    name: 'Rain drops',
    file: '/textures/rain/rain.jpg',
    status: 'current',
    use: 'Rain drops ANYWHERE there is rain (standing rule, repo-wide, Dec 2 ~03:11). The shared particle sprite for kind "drop" (lib/particles/sprites.js) is built from this image: the bright droplets are the sprite, the dark stone falls away, and the old vertical-streak envelope keeps the drop shape — so the rain still reads as falling streaks, now wearing the texture. Applied at once to every "drop" rain: Earth 2 precip, GTA city, Aethelgard, Jupiter 2, the Flying Dutchman sea rain. Hollow Earth elemental rain is LineSegments (no texture slot) — it still needs a re-render to textured streaks before the rule reaches it (see STATE.md). ParticleRain (notifications header) is light motes, not rain — untouched.',
    source: 'Merlin, Dec 2 2026 — water droplets beading on dark wet stone',
    width: 1170,
    height: 638,
    bytes: 367690,
    md5: '5f08e2ab2deaf8598da0d495af202875',
  },
  {
    id: 'ocean-water',
    name: 'Ocean water',
    file: '/textures/ocean/ocean.jpg',
    status: 'current',
    use: 'Oceans everywhere (standing rule, repo-wide, Dec 2 ~03:12). Earth 2 wears it on the water plane (repeat 30, one tile per 46.67 m) and the horizon sea ring (repeat 98, same tile scale) — mirrored in every edge; the light shimmers across the ripples, the texture drifting diagonally slow (0.008 / 0.005 offset units/s), "makes it feel alive" (see lib/textures/ocean.js). Oceans in other worlds still need the wrap (see STATE.md).',
    source: 'Merlin, Dec 2 2026 — blue rippling water surface',
    width: 1170,
    height: 638,
    bytes: 248444,
    md5: 'e49e5a3c5601db6851003f1b4276daaa',
  },
  {
    id: 'blood-flesh',
    name: 'Blood / flesh',
    file: '/textures/blood/blood.jpg',
    status: 'current',
    use: 'Blood orbs in Earth 2 — the blood sacs (the 🩸 collectibles Dracula trades for gifts) wear it on their cores (mirrored in every edge; the texture drifts slowly, 0.015 / 0.01 offset units/s, so the light moves on the blood — "all the same" as the other wraps, Dec 2 ~03:13). Only known use so far.',
    source: 'Merlin, Dec 2 2026 — dark red veiny blood/flesh',
    width: 1170,
    height: 638,
    bytes: 383043,
    md5: 'eb7726f493a8682cf9f6a0be1ded2bb2',
  },
  {
    id: 'acid-bubbling',
    name: 'Acid',
    file: '/textures/acid/acid.jpg',
    status: 'current',
    use: 'Acid wherever it exists ("where applicable", Dec 2 ~03:14) — Hollow Earth acid rivers + ooze pools wear it (mirrored in every edge; the river keeps its existing per-frame scroll, the pools drift slowly, 0.01 / 0.008 offset units/s — the same living-light treatment). Same standing treatment as the rest. Other worlds with acid still need the wrap (see STATE.md).',
    source: 'Merlin, Dec 2 2026 — bubbling green acid with amber patches',
    width: 1170,
    height: 638,
    bytes: 370603,
    md5: 'd0124439354f844b83966343e3b835fc',
  },
];

/** One entry by id, or null. */
export function textureById(id) {
  return TEXTURE_DATABASE.find((t) => t.id === id) || null;
}

/** The public path for a texture id, or null when unknown. This is
 *  how the world engine reads the database — never a bare string. */
export function texturePath(id) {
  const entry = textureById(id);
  return entry ? entry.file : null;
}

/** Every entry with the given status ('current' | 'alternate' |
 *  'unassigned'). */
export function texturesByStatus(status) {
  return TEXTURE_DATABASE.filter((t) => t.status === status);
}
