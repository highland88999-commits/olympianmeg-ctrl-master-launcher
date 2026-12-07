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
    use: 'Fortress of Solitude floor (ice plain + crystal-floor disc) and mountain walls; /music frost blend behind the UI (Dec 4 2026 — the same frost photo, reused, not a new file)',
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
    status: 'current',
    use: 'Wrap for fire elements — semi-transparent, so the flames read and the light passes through (same calibration as the crystals: enough light through, not washed out). Motion: VERTICAL, rising — the light scrolls up 0.15 offset units/s with a ~1 Hz flicker (±12% opacity), "should make it feel alive" (see lib/textures/fire.js). HOME Dec 4 ~22:15: the flame shell around the Ghost Rider chain — it flows OUTWARD around the coiled chain, perfectly blended and transparent (see lib/textures/fire.js chainFlameShell, app/ghost-rider/world3d.js ChainFx).',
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
{
    id: 'solar-sail-gold-panels',
    name: 'Gold solar panels',
    file: '/textures/solar-sail/gold-panels.jpg',
    status: 'current',
    use: 'Hub glider SAILS — the golden photovoltaic-panel wrap, mirrored in every edge, scrolling DOWN (offset.y +0.05/s, the beacon\'s downward fall). The photo carries the gold, so the sail material goes white; the variant sail colours are superseded by the wrap (see lib/hub-glider/wraps.js).',
    source: 'Merlin, Dec 4 2026 — golden solar-panel cells in a grid',
    width: 704,
    height: 1524,
    bytes: 493688,
    md5: '0112b1d3a1922bb4a47e399e5f81d8cc',
  },
{
    id: 'solar-sail-blue-grid',
    name: 'Blue grid',
    file: '/textures/solar-sail/blue-grid.jpg',
    status: 'current',
    use: 'Hub glider BOARD (the white hull under the sail) — the glowing blue grid wrap, mirrored in every edge, scrolling TOWARD the user (offset.x −0.05/s, toward the tail, where the chase camera sits). The photo carries the blue, so the board material goes white (see lib/hub-glider/wraps.js).',
    source: 'Merlin, Dec 4 2026 — glowing cyan-blue grid on dark navy',
    width: 704,
    height: 1524,
    bytes: 263522,
    md5: '7118eb0a4078f40efed0fdc79ba46d6f',
  },
{
    id: 'ghost-rider-hot-metal',
    name: 'Ghost Rider hot metal chain wrap',
    file: '/textures/ghost-rider/hot-metal.jpg',
    status: 'current',
    use: 'The Ghost Rider chain — hot orange brushed metal on the 7 torus links across his chest AND the thrown chain\'s extend + coil links (app/ghost-rider/world3d.js) — mirrored in every edge; the light crawls slowly along the links and the ember glow breathes, so the chain feels hot, not painted on (see lib/textures/hot-metal.js).',
    source: 'Merlin, Dec 4 2026 — hot orange brushed metal, Ghost Rider chain',
    width: 1170,
    height: 638,
    bytes: 217299,
    md5: 'e1c4ebf46f7a8893b27fb5fd8c089209',
  },
{
    id: 'ghost-rider-lava-walls',
    name: 'Lava-rock walls',
    file: '/textures/ghost-rider/lava-walls.jpg',
    status: 'current',
    use: "The Rider's world walls — black cracked rock, glowing orange lava/runes. REGISTERED + helper ready (lib/textures/lava-rock.js: the photo is map + emissiveMap, cracks glow from underneath, flow DOWN); NO walls exist in the Rider's world yet — the world is open endless ground under the no-barriers law, so the wrap waits on Merlin's word for where the walls go (see the walls-floors round STATE.md). Mirrored in every edge; the light animates on it.",
    source: 'Merlin, Dec 4 2026 — black cracked rock with glowing orange lava runes',
    width: 1170,
    height: 638,
    bytes: 370567,
    md5: 'd8a5180ec27de45948ce5ef771e6b7ad',
  },
{
    id: 'ghost-rider-lava-floors',
    name: 'Lava-cracked floors',
    file: '/textures/ghost-rider/lava-floors.jpg',
    status: 'current',
    use: "The Rider's world floor (StreamingGround) — the photo is both map and emissiveMap, so the bright orange cracks glow while the dark rock stays dark: light passing behind the image, lava flowing underneath. Flow ACROSS (offset.x drifts 0.012/s) + ~1 Hz emissive pulse. Mirrored in every edge (lib/textures/lava-rock.js). Also the Hermes Mall neon borders (Dec 4 ~23:23) — the same image wrapped around the storefront frames, spiralling slowly around each frame (lib/mall/wraps.js).",
    source: 'Merlin, Dec 4 2026 — black lava-cracked rock with glowing orange cracks',
    width: 1170,
    height: 638,
    bytes: 381796,
    md5: '59b8de90c0f72bbfdb76e9e7c3e96587',
  },
{
    id: 'hermes-mall-gold-floor',
    name: 'Gold streaks floor wrap',
    file: '/textures/mall/hermes-gold-floor.jpg',
    status: 'current',
    use: 'Hermes Mall concourse floor — gold vertical light streaks on a dark ground, flowing away down the corridor (mirrored in every edge; one instance tiled 7x6 per floor segment, copied across tiles; drifts away from the user, 0.02 offset units/s on -V). The floor is the light source, so the texture doubles as the emissive map.',
    source: 'Merlin, Dec 4 2026 — gold vertical light streaks and sparkles on a dark ground',
    width: 768,
    height: 1376,
    bytes: 527372,
    md5: 'd4e3b1aa96aad8a58c7dbffc18f8a615',
  },
{
    id: 'hermes-portal-frost',
    name: 'Frost portal',
    file: '/textures/mall/hermes-portal-frost.jpg',
    status: 'current',
    use: 'Hermes Mall store portal — the back-wall portal in each claimed store showroom wears this frost (mirrored in every edge, slowly rotating), so the black disc is a turning frost window. Same frost family as fortress-frost-floor-walls but a different, taller image (768x1376 vs 445x679; aHash distance 93/256 — not the same photo).',
    source: 'Merlin, Dec 4 2026 — blue frost/ice crystals with light flares, taller cut',
    width: 768,
    height: 1376,
    bytes: 368701,
    md5: 'b3ee98596532e84f42982ae080083a1b',
  },
{
    id: 'rock-stone',
    name: 'Stone',
    file: '/textures/rock/stone.jpg',
    status: 'current',
    use: 'Medusa statues in the Nether Realm (Hades) — every model turned to stone by the Medusa head wears it on the victim model; mirrored in every edge, light drifts slow so it feels alive',
    source: 'Merlin, Dec 4 2026 — grey speckled granite-like rock, his photo',
    width: 1170,
    height: 638,
    bytes: 507448,
    md5: 'c12350b1b2be15dbfdfb617ffc20555a',
  },
{
    id: 'medusa-snake-scales',
    name: 'Snake scales',
    file: '/textures/medusa/snake-scales.jpg',
    status: 'current',
    use: "Medusa's hair snakes (SnakeHair/SnakeSegments — Medusa herself + the held head) and her serpent coil — green hexagonal scales, mirrored in every edge",
    source: 'Merlin, Dec 4 2026 — green hexagonal scales, his photo',
    width: 1170,
    height: 638,
    bytes: 258931,
    md5: '5d5126fa3cd833f32627006fff40e71c',
  },
{
    id: 'medusa-lair-floor',
    name: 'Lair floor',
    file: '/textures/medusa/lair-floor.jpg',
    status: 'current',
    use: "Medusa's lair chamber floor — dark stone with Medusa faces and coiled snakes, mirrored in every edge so it tiles edge to edge with no seam",
    source: 'Merlin, Dec 4 2026 — dark stone floor with Medusa faces and coiled snakes, his photo',
    width: 1170,
    height: 638,
    bytes: 349850,
    md5: '5fdc39af3b85d59ef94f13724eca9646',
  },
{
    id: 'medusa-lair-walls',
    name: 'Lair walls',
    file: '/textures/medusa/lair-walls.jpg',
    status: 'current',
    use: "Medusa's lair walls — the pillar ring + entrance gate stonework, dark wall of coiled snakes, mirrored in every edge so it tiles edge to edge with no seam (the lair itself has no walls by law — a marked disc the walker can always step out of — so the texture lives on its standing stonework)",
    source: 'Merlin, Dec 4 2026 — dark wall of coiled snakes, his photo',
    width: 1170,
    height: 638,
    bytes: 356130,
    md5: '1b2186931830ba43184e81bc4e41c2a1',
  },
{
    id: 'ghost-aura',
    name: 'Ghost aura',
    file: null,
    procedural: true,
    status: 'current',
    use: 'The ghost-aura wrap for soul copies in the Land of the Dead (Dust) — a procedural Dust-pale wisp: pale lavender-white veil, faint Dust-rose tendrils rising like breath, grave-pale speckles; mirrored in every edge, drifting upward 0.01/s so it feels alive. The LoD round applies it to the soul-copy models when it builds them; no 3D soul-copy model exists yet',
    source: 'House-made procedural (lib/textures/ghost-aura.js), Dec 5 2026 — Merlin: "Let the round try..." — no photo sent, the round designed it from the Land of the Dead Dust theme',
    width: 128,
    height: 256,
    bytes: 131072,
    md5: null,
  },
{
    id: 'streaming-drones-gold-streaks',
    name: 'Gold streaks (streaming drones)',
    file: '/textures/drones/gold-streaks.jpg',
    status: 'current',
    use: 'Streaming drones gold wrap — the body wrap for the 4 CGI drone cameras (lib/drones/drone-look.js): gold vertical light streaks + sparkles on black, mirrored in every edge, scrolling UP RAPIDLY (offset.y -0.6/s, the fire convention for rising) so the wrap feels alive',
    source: 'Merlin, Dec 5 2026 — gold vertical light streaks and sparkles on a dark ground, the gold graphic for the streaming drones (video standard)',
    width: 768,
    height: 1376,
    bytes: 527430,
    md5: '422eb5adc9f962b6a42b95d7582cdff6',
  },
{
    id: 'sentinels-emblem',
    name: 'Sentinels emblem',
    file: '/textures/sentinels/emblem.jpg',
    status: 'current',
    use: 'Sentinels program emblem — the mark of the order: black circle, gold omega, on red with stars. Program page, hub entry, and the Blade Runner world gate. A mark, not a wrap — shown whole, never tiled.',
    source: 'Merlin, Dec 6 2026 — the Sentinels graphic he sent for the program',
    width: 179,
    height: 184,
    bytes: 11487,
    md5: 'f134d18579f6c6cd1bb42c0e65dce935',
  },
  // Mars 2 night-lighting round (Merlin, Dec 6, 2026): the seven
  // Blade Runner wrap panels that dress the build-mode borders
  // (one per building/plot type) and the built-mine borders.
  // Copied verbatim from the texture-wrap round's catalog
  // (~/workspace/blade-runner-textures/repo/lib/textures/catalog.js)
  // with the same files at the same public paths — identical
  // content either way the pushes land, no conflict.
  {
    id: 'blade-runner-wrap-dragon',
    name: 'Gold dragon panel',
    file: '/textures/blade-runner/wrap-dragon.jpg',
    status: 'current',
    use: 'Blade Runner building wrap — tall panel between the windows (batch 2): gold dragon, teal/gold, "OFF-WORLD • 2049"',
    source: 'Merlin, Dec 6 2026 — gold dragon, his photo',
    width: 912,
    height: 2736,
    bytes: 1050231,
    md5: 'a130cf03fa11ca0aeab77777fd1e49a9',
  },
  {
    id: 'blade-runner-wrap-phoenix',
    name: 'Phoenix panel',
    file: '/textures/blade-runner/wrap-phoenix.jpg',
    status: 'current',
    use: 'Blade Runner building wrap — tall panel between the windows (batch 3): orange fire bird, circuit wings, "WAKE • RISING • 2089"',
    source: 'Merlin, Dec 6 2026 — phoenix, his photo',
    width: 1120,
    height: 2240,
    bytes: 1142473,
    md5: '2ec6a53c4746f0de100a401bf249d18a',
  },
  {
    id: 'blade-runner-wrap-jellyfish',
    name: 'Jellyfish panel',
    file: '/textures/blade-runner/wrap-jellyfish.jpg',
    status: 'current',
    use: 'Blade Runner building wrap — tall panel between the windows (batch 4): three purple/cyan neon jellyfish',
    source: 'Merlin, Dec 6 2026 — jellyfish, his photo',
    width: 1120,
    height: 2240,
    bytes: 887989,
    md5: 'a16ae952dd8d56af6fbb202f3e082f13',
  },
  {
    id: 'blade-runner-wrap-wave',
    name: 'Great wave panel',
    file: '/textures/blade-runner/wrap-wave.jpg',
    status: 'current',
    use: 'Blade Runner building wrap — tall panel between the windows (batch 5): cyan/gold great wave, "LA·2019"',
    source: 'Merlin, Dec 6 2026 — great wave, his photo',
    width: 1120,
    height: 2240,
    bytes: 1076659,
    md5: '037a1250366d308999d5794e287285ae',
  },
  {
    id: 'blade-runner-wrap-panther',
    name: 'Black panther panel',
    file: '/textures/blade-runner/wrap-panther.jpg',
    status: 'current',
    use: 'Blade Runner building wrap — tall panel between the windows (batch 10, 40 of 50): black panther, teal spots, purple eyes, "夜行", "2077"',
    source: 'Merlin, Dec 6 2026 — black panther, his photo',
    width: 1120,
    height: 2240,
    bytes: 927096,
    md5: 'c8266e1cb9e4b8004c69c0a8a89cf3ac',
  },
  {
    id: 'blade-runner-wrap-tea-house',
    name: 'Tea house panel',
    file: '/textures/blade-runner/wrap-tea-house.jpg',
    status: 'current',
    use: 'Blade Runner building wrap — tall panel between the windows (batch 10): hooded man pouring tea, "茶屋 / TEA HOUSE", "HOT • STEAM • 24H", "夜茶", "拉麵", "熱茶", "湯", "STEAM & REST", "OPEN", "24H"',
    source: 'Merlin, Dec 6 2026 — tea house, his photo',
    width: 1120,
    height: 2240,
    bytes: 967465,
    md5: 'd8bd0610363599452e6ea374d3e0e736',
  },
  {
    id: 'blade-runner-wrap-harbor',
    name: 'Harbor panel',
    file: '/textures/blade-runner/wrap-harbor.jpg',
    status: 'current',
    use: 'Blade Runner building wrap — tall panel between the windows (batch 10): lighthouse beam, cranes, ships, drones, "第7港", "OFF-WORLD • HARBOR — SECTOR 12 —", "LOSANG • 2079", "UNAUTHORIZED ZONE — KEEP OUT"',
    source: 'Merlin, Dec 6 2026 — harbor, his photo',
    width: 1120,
    height: 2240,
    bytes: 624899,
    md5: '033767271b2441ac8cef4f0dee07810a',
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
