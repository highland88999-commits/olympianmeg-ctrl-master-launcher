// lib/perfect-storm/wraps.js — THE PERFECT STORM wrap registry.
//
// The 58 surfaces from the design doc (perfect-storm-game-design.md
// §5): boat 14, harbour 10, ocean/sky 10, fish/gear/crew 12,
// menus/orbs/UI 12. Every surface names the texture file the
// graphics package will deliver under /textures/perfect-storm/ and
// a fallback colour the scene wears until (or unless) that file
// exists — never bare white, never a crash, never magenta (magenta
// in-world means "wrap me", Merlin's standing rule; it is reserved
// and appears in no fallback here).
//
// Pure module: no three, no React — node-testable, and the map CSV
// for the graphics package can be generated straight from this.
// The scene (components/perfect-storm/PerfectStormScene.jsx) loads
// `path` with a TextureLoader whose onError resolves to null, then
// renders the material in `fallback`. Wraps mirror on every edge
// (MirroredRepeatWrapping in the scene), per the wrap rule.
//
// Orb-face note: the design lists more orb faces than the 12-slot
// UI group holds, so related faces share a slot (work = bait/clip +
// gaff + ice; repair = repair + radio + chart; chrome = info +
// fullscreen + home). Split them later if the package grows.

const T = '/textures/perfect-storm/';

// Delivered Dec 11, 2026 (Graphics Muse via Merlin): 58/58 files
// verified against perfect-storm-graphics-map-final.csv (MD5 +
// dimensions). Each key names its delivered file explicitly; the
// fallback colour still renders if a file ever goes missing.
function wrap(file, fallback, group, label) {
  return { path: `${T}${file}`, fallback, group, label };
}

export const PERFECT_STORM_WRAPS = {
  // --- Boat (14) -------------------------------------------------
  'boat-hull': wrap('ps-boat-hull.jpg', '#1d4d33', 'boat', 'Hull sides/bow/stern — green above, rust-red below, name board'),
  'wheelhouse-exterior': wrap('ps-boat-wheelhouse-exterior.jpg', '#e8e4da', 'boat', 'Wheelhouse exterior — white, salt-streaked'),
  'wheelhouse-interior': wrap('ps-boat-wheelhouse-interior.jpg', '#5a4632', 'boat', 'Wheelhouse interior panels — wood trim, charts, radios'),
  'wheelhouse-windows': wrap('ps-boat-window-frames.jpg', '#22303a', 'boat', 'Wheelhouse window frames / glass surround'),
  'deck-plating': wrap('ps-boat-deck-plating.jpg', '#4a4f52', 'boat', 'Deck plating — wet steel, worn paint'),
  'stern-deck': wrap('ps-boat-stern-deck.jpg', '#3f4a44', 'boat', 'Stern working deck'),
  'line-drum': wrap('ps-boat-line-drum.jpg', '#6b5636', 'boat', 'Line drum + leader carts'),
  'bait-table': wrap('ps-boat-bait-table.jpg', '#7a6a4f', 'boat', 'Bait table'),
  'hold-interior': wrap('ps-boat-hold-interior.jpg', '#2c3e46', 'boat', 'Hold interior — ice and stacked fish'),
  galley: wrap('ps-boat-galley.jpg', '#8a6f4d', 'boat', 'Galley'),
  bunks: wrap('ps-boat-bunks.jpg', '#4f5a63', 'boat', 'Bunks'),
  'mast-rigging': wrap('ps-boat-mast-rigging.jpg', '#3a3f42', 'boat', 'Mast / rigging / antennas'),
  'outriggers-birds': wrap('ps-boat-outriggers-birds.jpg', '#5c5148', 'boat', 'Outriggers + stabiliser birds'),
  'life-raft-floats': wrap('ps-boat-raft-buoys-floats.jpg', '#c85a28', 'boat', 'Life raft / buoys / floats set'),

  // --- Harbour / Gloucester (10) ---------------------------------
  'dock-pilings': wrap('ps-harbour-dock-pilings.jpg', '#5d4a33', 'harbour', 'Dock + pilings'),
  'fish-plant': wrap('ps-harbour-fish-plant.jpg', '#7d7466', 'harbour', 'Fish plant / offload shed'),
  'bar-exterior': wrap('ps-harbour-bar-exterior.jpg', '#6e4a2f', 'harbour', "Bar exterior — warm wood, amber windows"),
  'bar-interior': wrap('ps-harbour-bar-interior.jpg', '#7a5230', 'harbour', 'Bar interior'),
  memorial: wrap('ps-harbour-memorial.jpg', '#6a6f72', 'harbour', 'Memorial statue base / plaques'),
  'harbour-houses': wrap('ps-harbour-houses-row.jpg', '#8a7a68', 'harbour', 'Harbour houses row'),
  lighthouse: wrap('ps-harbour-lighthouse.jpg', '#d8d2c4', 'harbour', 'Lighthouse / beacon'),
  'sister-boat': wrap('ps-harbour-sister-boat.jpg', '#274d5e', 'harbour', 'Moored sister boat'),
  'crates-barrels': wrap('ps-harbour-crates-barrels-gear.jpg', '#77644a', 'harbour', 'Crates / barrels / gear piles'),
  'harbour-water': wrap('ps-harbour-water-edge.jpg', '#33505a', 'harbour', 'Harbour water edge / foam'),

  // --- Ocean / storm sky (10) ------------------------------------
  'sea-calm': wrap('ps-ocean-calm-sea.jpg', '#2e5a66', 'ocean', 'Calm sea face'),
  'sea-building': wrap('ps-ocean-building-sea.jpg', '#33525c', 'ocean', 'Building sea face'),
  'sea-gale': wrap('ps-ocean-gale-sea.jpg', '#2c444e', 'ocean', 'Gale sea face'),
  'sea-peak': wrap('ps-ocean-peak-sea.jpg', '#1e323e', 'ocean', 'Peak storm sea face — black-blue'),
  'rogue-face': wrap('ps-ocean-rogue-wave.jpg', '#16262f', 'ocean', 'Rogue wave face — smooth dark wall'),
  'foam-overlay': wrap('ps-ocean-foam-overlay.jpg', '#cfd8d4', 'ocean', 'Foam / whitecap overlay'),
  'spray-sheet': wrap('ps-ocean-spray-sheet.jpg', '#b9c6c4', 'ocean', 'Spray sheet'),
  'sky-calm': wrap('ps-ocean-calm-sky.jpg', '#c8a06a', 'ocean', 'Calm sky — warm harbour amber'),
  'sky-storm': wrap('ps-ocean-storm-sky.jpg', '#2a343c', 'ocean', 'Storm sky — low wet-concrete ceiling'),
  'sky-lull': wrap('ps-ocean-lull-sunbreak.jpg', '#a8b6ba', 'ocean', 'Lull sunbreak sky'),

  // --- Fish / gear / crew (12) -----------------------------------
  swordfish: wrap('ps-fish-swordfish.jpg', '#5a7a94', 'fish', 'Swordfish (ordinary) — silver-blue'),
  'swordfish-monster': wrap('ps-fish-swordfish-monster.jpg', '#476a86', 'fish', 'Swordfish (monster)'),
  'mako-shark': wrap('ps-fish-mako-shark.jpg', '#4c5e6a', 'fish', 'Mako shark'),
  yellowfin: wrap('ps-fish-yellowfin-tuna.jpg', '#3e6a7a', 'fish', 'Yellowfin tuna'),
  bait: wrap('ps-gear-bait.jpg', '#9a8a72', 'fish', 'Bait — squid / mackerel'),
  'hooks-lightsticks': wrap('ps-gear-hooks-gangions.jpg', '#7ac74f', 'fish', 'Hooks / gangions / light sticks'),
  'gaffs-knives': wrap('ps-gear-gaffs-knives.jpg', '#8b9296', 'fish', 'Gaffs / knives'),
  ice: wrap('ps-gear-ice-shovel.jpg', '#c4d6da', 'fish', 'Ice blocks / shovel'),
  'oilskins-orange': wrap('ps-crew-oilskins.jpg', '#d96a1e', 'fish', 'Oilskin set — orange'),
  'oilskins-yellow': wrap('ps-crew-oilskins.jpg', '#d9b41e', 'fish', 'Oilskin set — yellow / hi-vis'),
  crew: wrap('ps-crew-six.jpg', '#b07a52', 'fish', 'Crew faces / bodies (fictional)'),
  captain: wrap('ps-crew-captain.jpg', '#a06a44', 'fish', 'Captain figure'),

  // --- Menus / orbs / UI art (12) --------------------------------
  'realm-banner': wrap('ps-ui-realm-banner.jpg', '#24343e', 'ui', 'Realm banner'),
  'menu-row': wrap('ps-ui-menu-row.webp', '#2c3e46', 'ui', 'Menu row art'),
  'loading-title': wrap('ps-ui-loading-title.jpg', '#1e323e', 'ui', 'Loading / title art'),
  'weather-chart': wrap('ps-ui-weather-chart.jpg', '#d8cdb2', 'ui', 'Weather chart paper — radiofax, partial'),
  'radio-face': wrap('ps-ui-radio-face.jpg', '#3c4145', 'ui', 'Radio set face'),
  'payout-ledger': wrap('ps-ui-share-ledger.jpg', '#ddd2b8', 'ui', 'Share pay-out ledger paper'),
  'orb-steer': wrap('orb-steer.webp', '#33525c', 'ui', 'Orb face — steer'),
  'orb-throttle': wrap('orb-throttle.webp', '#33525c', 'ui', 'Orb face — throttle'),
  'orb-work': wrap('orb-bait.webp', '#33525c', 'ui', 'Orb faces — bait/clip, gaff, ice'),
  'orb-repair': wrap('orb-repair.webp', '#33525c', 'ui', 'Orb faces — repair, radio, chart'),
  'orb-home': wrap('orb-home.webp', '#33525c', 'ui', 'Orb face — home / harbour'),
  'orb-chrome': wrap('orb-fullscreen.webp', '#33525c', 'ui', 'Orb faces — info, fullscreen (standard)'),
  'light-sticks': wrap('ps-gear-light-sticks.jpg', '#7ac74f', 'fish', 'Light sticks'),
  'god-banner': wrap('ps-ui-god-banner.jpg', '#24343e', 'ui', 'Sea-god banner (held — no Poseidon menu; Artemis hosts the realm)'),
  'info-block': wrap('ps-ui-info-block.jpg', '#24343e', 'ui', 'Info block art'),
  'orb-gaff': wrap('orb-gaff.webp', '#33525c', 'ui', 'Orb face — gaff (sliced from deck-work sheet)'),
  'orb-ice': wrap('orb-ice.webp', '#33525c', 'ui', 'Orb face — ice (sliced from systems sheet)'),
  'orb-radio': wrap('orb-radio.webp', '#33525c', 'ui', 'Orb face — radio (sliced from wheelhouse sheet)'),
  'orb-chart': wrap('orb-chart.webp', '#33525c', 'ui', 'Orb face — weather chart (sliced from wheelhouse sheet)'),
  // --- Storm loop (Dec 14, 2026) — 15/15 delivered same day,
  // verified MD5 + 1170x1170 against the filled map, registered in
  // lib/textures/catalog.js (680 -> 695). Fallback colours remain
  // if a file ever goes missing. ----------------------------------
  'heli-exterior': wrap('ps-loop-heli-exterior.jpg', '#c85a28', 'loop', 'Coast guard helicopter exterior — orange/white rescue livery, fictional markings'),
  'heli-interior': wrap('ps-loop-heli-interior.jpg', '#3c4145', 'loop', 'Helicopter cockpit interior — gauges, cyclic, wet glass'),
  'heli-rotor': wrap('ps-loop-heli-rotor.jpg', '#2c2f33', 'loop', 'Rotor blades / hub'),
  'coast-guard-crew': wrap('ps-loop-coast-guard-crew.jpg', '#c85a28', 'loop', 'Coast guard rescue swimmer + hoist operator (fictional)'),
  'town-landing': wrap('ps-loop-town-landing.jpg', '#5d6d75', 'loop', 'Harbour helipad / town landing in storm light'),
  'town-shelter': wrap('ps-loop-town-shelter.jpg', '#6a4a34', 'loop', 'Town shelter interior — stove, wet oilskins, window on the storm'),
  'underwater-depths': wrap('ps-loop-underwater-depths.jpg', '#0d2733', 'loop', 'Underwater depths — dark blue-green, light dying above'),
  'sinking-hull': wrap('ps-loop-sinking-hull.jpg', '#1d3a2c', 'loop', 'Sinking hull below the surface, bubbles, debris'),
  swimmer: wrap('ps-loop-swimmer.jpg', '#d96a1e', 'loop', 'Swimmer in oilskins in storm seas (fictional)'),
  'storm-wall': wrap('ps-loop-storm-wall.jpg', '#232e38', 'loop', 'Approaching storm wall — shelf cloud over black sea'),
  'storm-lull-sky': wrap('ps-loop-storm-lull-sky.jpg', '#a8b6ba', 'loop', 'Lull sky between storms — sunbreak, another bank behind'),
  'orb-view': wrap('orb-view.webp', '#33525c', 'loop', 'Orb face — 1st/3rd person view toggle'),
  'orb-jump': wrap('orb-jump.webp', '#33525c', 'loop', 'Orb face — jump overboard'),
  'orb-land': wrap('orb-land.webp', '#33525c', 'loop', 'Orb face — land the helicopter'),
  'orb-heli': wrap('orb-heli.webp', '#33525c', 'loop', 'Orb face — helicopter / rescue'),
  // --- Round 2 (Dec 15, 2026) — 16/16 delivered in the relay
  // bundle, verified MD5 + 1170x1170 against the filled map,
  // registered in lib/textures/catalog.js (695 -> 711). Flags
  // shipped as-is (regen offered): lighthouse-fish lifebuoy,
  // capsized-hull orange line, orb-eject armchair seat, orb-compass
  // layered north point, orb-sail lighthouse tower, town life rings,
  // bar misty sides, helipad blue centre disc. -------------------
  'ship-cockpit': wrap('ps-r2-ship-cockpit.jpg', '#3c4145', 'round2', 'Wheelhouse cockpit interior — wheel, gauges, radar, wet glass'),
  'heli-cockpit': wrap('ps-r2-heli-cockpit.jpg', '#33383d', 'round2', 'Helicopter cockpit interior — cyclic, collective, instruments'),
  'harbour-dock': wrap('ps-r2-harbour-dock.jpg', '#5d4a33', 'round2', 'Harbour dock at dawn — crates, moored boats, amber light'),
  'town-fish-market': wrap('ps-r2-town-fish-market.jpg', '#6a5638', 'round2', 'Town fish market — where delivered fish land'),
  'lighthouse-rock': wrap('ps-r2-lighthouse-rock.jpg', '#8a4a3a', 'round2', 'Storm-beaten lighthouse on rocks, red/white bands'),
  'lighthouse-fish': wrap('ps-r2-lighthouse-fish.jpg', '#2e5a66', 'round2', 'Glowing fish shoal / catch crates at lighthouse base'),
  'mosasaurus-skin': wrap('ps-r2-mosasaurus-skin.jpg', '#33424a', 'round2', 'Mosasaurus hide texture — dark slate scales'),
  'capsized-hull': wrap('ps-r2-capsized-hull.jpg', '#6e3524', 'round2', 'Upturned hull bottom — rust-red, barnacles'),
  'orb-boost': wrap('orb-boost.webp', '#33525c', 'round2', 'Orb face — boost'),
  'orb-eject': wrap('orb-eject.webp', '#33525c', 'round2', 'Orb face — eject'),
  'orb-compass': wrap('orb-compass.webp', '#33525c', 'round2', 'Orb face — compass'),
  'orb-sail': wrap('orb-sail.webp', '#33525c', 'round2', 'Orb face — sail from harbour'),
  'town-buildings-night': wrap('ps-r2-town-buildings-night.jpg', '#6a5a4a', 'round2', 'Town buildings at night — lit windows, glowing'),
  'bar-exterior-night': wrap('ps-r2-bar-exterior-night.jpg', '#5a4030', 'round2', 'Bar exterior at night — neon, lanterns, lit windows'),
  'helipad-surroundings-night': wrap('ps-r2-helipad-surroundings-night.jpg', '#4a545c', 'round2', 'Helipad surroundings at night — edge lights glowing'),
  'dock-lanterns': wrap('ps-r2-dock-lanterns.jpg', '#5d4a33', 'round2', 'Dock lanterns and posts at night, glowing'),
};

export const PERFECT_STORM_WRAP_GROUPS = ['boat', 'harbour', 'ocean', 'fish', 'ui', 'loop', 'round2'];

/** The wrap for a surface key — unknown keys get a safe slate, never white. */
export function wrapFor(key) {
  return PERFECT_STORM_WRAPS[key] || { path: null, fallback: '#33525c', group: 'ui', label: key };
}

/** Every key in one group, in registry order (for the map CSV). */
export function wrapKeysByGroup(group) {
  return Object.keys(PERFECT_STORM_WRAPS).filter(
    (key) => PERFECT_STORM_WRAPS[key].group === group
  );
}
