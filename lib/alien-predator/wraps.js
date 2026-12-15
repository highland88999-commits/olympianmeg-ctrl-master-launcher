// lib/alien-predator/wraps.js — Alien + Predator + Crossover wrap registry.
// All 84 graphics-package surfaces (72 Dec 12 + 12 round 2), keyed by surface ID. Art returns
// through Merlin later; until then (or if a file goes missing) each
// surface wears its procedural fallback colour — never bare white,
// never magenta (magenta means "wrap me"). Paths are the package
// delivery paths; filenames are fixed by the map CSV.

const T = '/textures/alien-predator/';

function wrap(file, fallback, group, label) {
  return { path: `${T}${file}`, fallback, group, label };
}

export const ALIEN_PREDATOR_WRAPS = {
  // --- Alien World ---
  "ap-alien-derelict-hull": wrap("ap-alien-derelict-hull.jpg", "#26343a", "Alien World", "the landed derelict vessel exterior and approach landmark"),
  "ap-alien-airlock-portal": wrap("ap-alien-airlock-portal.jpg", "#31424a", "Alien World", "walk-through airlock portal frames between exterior, station and hive zones"),
  "ap-alien-corridor-wall": wrap("ap-alien-corridor-wall.jpg", "#3a3428", "Alien World", "main station and derelict corridor walls"),
  "ap-alien-corridor-floor": wrap("ap-alien-corridor-floor.jpg", "#24382f", "Alien World", "corridor, engineering and colony interior floors"),
  "ap-alien-ceiling-vents": wrap("ap-alien-ceiling-vents.jpg", "#4a3b2a", "Alien World", "corridor ceilings, vent mouths and overhead stalking routes"),
  "ap-alien-engineering-wall": wrap("ap-alien-engineering-wall.jpg", "#2d4a42", "Alien World", "engineering, reactor-adjacent and power-restoration rooms"),
  "ap-alien-medical-lab": wrap("ap-alien-medical-lab.jpg", "#513f2d", "Alien World", "medical bay, specimen lab and quarantine rooms"),
  "ap-alien-cryo-bay": wrap("ap-alien-cryo-bay.jpg", "#354b52", "Alien World", "crew cryo bay, spawn room and safe-room walls"),
  "ap-alien-cargo-hold": wrap("ap-alien-cargo-hold.jpg", "#26343a", "Alien World", "cargo hold walls, crate stacks and cover objects"),
  "ap-alien-colony-exterior": wrap("ap-alien-colony-exterior.jpg", "#31424a", "Alien World", "surface colony buildings, processor exterior and landing approach"),
  "ap-alien-colony-interior": wrap("ap-alien-colony-interior.jpg", "#3a3428", "Alien World", "abandoned habitat rooms, barricade rooms and rescue spaces"),
  "ap-alien-hive-resin-wall": wrap("ap-alien-hive-resin-wall.jpg", "#24382f", "Alien World", "hive walls and resin-creep overlays showing infestation depth"),
  "ap-alien-hive-floor": wrap("ap-alien-hive-floor.jpg", "#4a3b2a", "Alien World", "hive floors, cocoon alcoves and slowed-movement resin ground"),
  "ap-alien-egg-cluster": wrap("ap-alien-egg-cluster.jpg", "#2d4a42", "Alien World", "egg props, egg chamber dressing and lifecycle objective markers"),
  "ap-alien-lifecycle-sheet": wrap("ap-alien-lifecycle-sheet.jpg", "#513f2d", "Alien World", "lifecycle reference dressing, lab specimens and build-side variant guidance"),
  "ap-alien-acid-resin-decals": wrap("ap-alien-acid-resin-decals.jpg", "#354b52", "Alien World", "acid-burn decals, resin creep decals and damage overlays"),
  "ap-alien-queen-chamber": wrap("ap-alien-queen-chamber.jpg", "#26343a", "Alien World", "queen chamber walls and boss-arena backdrop"),
  "ap-alien-queen-eggsac": wrap("ap-alien-queen-eggsac.jpg", "#31424a", "Alien World", "queen egg-laying tube, support struts and boss weak-point surfaces"),
  "ap-alien-pressure-door": wrap("ap-alien-pressure-door.jpg", "#3a3428", "Alien World", "sealed doors, barricade doors and objective door faces"),
  "ap-alien-landing-bay": wrap("ap-alien-landing-bay.jpg", "#24382f", "Alien World", "landing pad, dropship bay floor and extraction zone"),
  // --- Predator World ---
  "ap-predator-jungle-canopy": wrap("ap-predator-jungle-canopy.jpg", "#24402c", "Predator World", "jungle sky dome and canopy backdrop"),
  "ap-predator-jungle-floor": wrap("ap-predator-jungle-floor.jpg", "#35543a", "Predator World", "jungle ground, trails and trap-preparation areas"),
  "ap-predator-trunks-vines": wrap("ap-predator-trunks-vines.jpg", "#5a4630", "Predator World", "giant tree trunks, canopy supports and vertical hunting routes"),
  "ap-predator-riverbank-mud": wrap("ap-predator-riverbank-mud.jpg", "#2f5a54", "Predator World", "riverbanks, mud-masking spots and cloak-breaking water edges"),
  "ap-predator-waterfall-rocks": wrap("ap-predator-waterfall-rocks.jpg", "#6b5636", "Predator World", "waterfall cliff, plunge pool rocks and escape landmark"),
  "ap-predator-camp-gear": wrap("ap-predator-camp-gear.jpg", "#3c4650", "Predator World", "armed camp walls, crates, tents and prey staging areas"),
  "ap-predator-city-rooftop": wrap("ap-predator-city-rooftop.jpg", "#70543a", "Predator World", "city rooftops, parapets and vertical hunting routes"),
  "ap-predator-city-alley": wrap("ap-predator-city-alley.jpg", "#2c4a3a", "Predator World", "alley walls, warehouse exteriors and city ambush routes"),
  "ap-predator-city-street": wrap("ap-predator-city-street.jpg", "#24402c", "Predator World", "city streets, intersections and ground-level hunt routes"),
  "ap-predator-warehouse": wrap("ap-predator-warehouse.jpg", "#35543a", "Predator World", "warehouse, meat-plant-inspired cold rooms and indoor hunt spaces"),
  "ap-predator-trophy-wall": wrap("ap-predator-trophy-wall.jpg", "#5a4630", "Predator World", "hunter ship trophy display and honour-progress backdrop"),
  "ap-predator-ship-interior": wrap("ap-predator-ship-interior.jpg", "#2f5a54", "Predator World", "hunter ship interior, spawn chamber and elder audience space"),
  "ap-predator-cloak-shimmer": wrap("ap-predator-cloak-shimmer.jpg", "#6b5636", "Predator World", "cloaked hunter distortion overlay and cloak-failure effect"),
  "ap-predator-thermal-overlay": wrap("ap-predator-thermal-overlay.jpg", "#3c4650", "Predator World", "thermal vision mode backdrop, mask-view frame and heat-reading effect"),
  "ap-predator-wrist-computer": wrap("ap-predator-wrist-computer.jpg", "#70543a", "Predator World", "wrist-device prop, self-destruct countdown surface and hunter UI dressing"),
  "ap-predator-weapon-rack": wrap("ap-predator-weapon-rack.jpg", "#2c4a3a", "Predator World", "spear, blade, disc and net weapon props and build-side reference"),
  "ap-predator-cannon-armour": wrap("ap-predator-cannon-armour.jpg", "#24402c", "Predator World", "shoulder-cannon prop, armour pieces and hunter variant reference"),
  "ap-predator-mask-reference": wrap("ap-predator-mask-reference.jpg", "#35543a", "Predator World", "hunter mask variants, elder/young hunter dressing and build-side reference"),
  "ap-predator-prey-patrol": wrap("ap-predator-prey-patrol.jpg", "#5a4630", "Predator World", "armed prey NPC variants, camp dressing and hunt-target reference"),
  "ap-predator-mud-trail-decals": wrap("ap-predator-mud-trail-decals.jpg", "#2f5a54", "Predator World", "mud-masking decals, tracks, broken foliage and hunt clues"),
  // --- Crossover ---
  "ap-crossover-pyramid-exterior": wrap("ap-crossover-pyramid-exterior.jpg", "#4a4238", "Crossover", "buried pyramid exterior, ice approach landmark and arena entrance"),
  "ap-crossover-pyramid-entrance": wrap("ap-crossover-pyramid-entrance.jpg", "#5a5042", "Crossover", "pyramid entrance walk-through portal and rite threshold"),
  "ap-crossover-pyramid-corridor": wrap("ap-crossover-pyramid-corridor.jpg", "#31424a", "Crossover", "reconfiguring corridor walls, sealed passages and maze surfaces"),
  "ap-crossover-sacrificial-chamber": wrap("ap-crossover-sacrificial-chamber.jpg", "#6a5a42", "Crossover", "egg-delivery chamber, host slabs and interrupt objective space"),
  "ap-crossover-queen-containment": wrap("ap-crossover-queen-containment.jpg", "#24382f", "Crossover", "captive queen chamber, chains, restraints and release objective"),
  "ap-crossover-egg-altar": wrap("ap-crossover-egg-altar.jpg", "#7a6a4f", "Crossover", "egg conveyor, altar mechanism and sacrificial delivery props"),
  "ap-crossover-arena-floor": wrap("ap-crossover-arena-floor.jpg", "#354b52", "Crossover", "crossover arena floor, duel ground and species clash space"),
  "ap-crossover-arena-traps": wrap("ap-crossover-arena-traps.jpg", "#8aa0a8", "Crossover", "arena trap walls, spike gates, net anchors and shifting hazards"),
  "ap-crossover-ice-cavern": wrap("ap-crossover-ice-cavern.jpg", "#4a4238", "Crossover", "ice cavern walls, descent shaft and pyramid approach"),
  "ap-crossover-ice-floor": wrap("ap-crossover-ice-floor.jpg", "#5a5042", "Crossover", "ice floors, queen-drag escape route and surface arena ground"),
  "ap-crossover-portal-alien-side": wrap("ap-crossover-portal-alien-side.jpg", "#31424a", "Crossover", "portal in the Alien world leading to the Predator realm"),
  "ap-crossover-portal-predator-side": wrap("ap-crossover-portal-predator-side.jpg", "#6a5a42", "Crossover", "portal in the Predator world leading to the Alien realm"),
  "ap-crossover-arena-sky": wrap("ap-crossover-arena-sky.jpg", "#24382f", "Crossover", "crossover surface sky dome and ice-arena backdrop"),
  "ap-crossover-expedition-camp": wrap("ap-crossover-expedition-camp.jpg", "#7a6a4f", "Crossover", "human expedition camp, gear staging and caught-between spaces"),
  // --- Menus, Orbs and UI ---
  "ap-ui-alien-banner": wrap("ap-ui-alien-banner.jpg", "#26343a", "Menus, Orbs and UI", "Alien world banner and loading/header surfaces"),
  "ap-ui-predator-banner": wrap("ap-ui-predator-banner.jpg", "#35543a", "Menus, Orbs and UI", "Predator world banner and loading/header surfaces"),
  "ap-ui-crossover-banner": wrap("ap-ui-crossover-banner.jpg", "#4a4238", "Menus, Orbs and UI", "crossover banner and shared hunting-ground header surfaces"),
  "ap-ui-alien-menu-row": wrap("ap-ui-alien-menu-row.webp", "#31424a", "Menus, Orbs and UI", "program menu row for the Alien world (provisional menu path)"),
  "ap-ui-predator-menu-row": wrap("ap-ui-predator-menu-row.webp", "#5a4630", "Menus, Orbs and UI", "program menu row for the Predator world (provisional menu path)"),
  "ap-ui-crossover-menu-row": wrap("ap-ui-crossover-menu-row.webp", "#2d4a42", "Menus, Orbs and UI", "program menu row for the crossover world (provisional menu path)"),
  "ap-ui-god-menu-banner": wrap("ap-ui-god-menu-banner.jpg", "#26343a", "Menus, Orbs and UI", "god-menu banner if Merlin creates or assigns a hunt menu home"),
  "ap-ui-loading-art": wrap("ap-ui-loading-art.jpg", "#35543a", "Menus, Orbs and UI", "shared loading/title backdrop for all three worlds"),
  "ap-ui-motion-tracker-face": wrap("ap-ui-motion-tracker-face.jpg", "#4a4238", "Menus, Orbs and UI", "motion tracker device face and HUD dressing; live blips are code"),
  "ap-ui-thermal-hud-face": wrap("ap-ui-thermal-hud-face.jpg", "#31424a", "Menus, Orbs and UI", "thermal vision HUD dressing; live heat targets are code"),
  "ap-ui-alien-orb-sheet": wrap("ap-ui-alien-orb-sheet.webp", "#5a4630", "Menus, Orbs and UI", "Alien controls -- tracker, flare, seal/weld, return-to-base"),
  "ap-ui-predator-orb-sheet": wrap("ap-ui-predator-orb-sheet.webp", "#2d4a42", "Menus, Orbs and UI", "Predator controls -- cloak, thermal vision, shoulder cannon, return-to-base"),
  "ap-ui-crossover-orb-sheet": wrap("ap-ui-crossover-orb-sheet.webp", "#26343a", "Menus, Orbs and UI", "crossover controls -- realm portal, trophy, alliance mark, return-to-base"),
  "ap-ui-objective-panel": wrap("ap-ui-objective-panel.jpg", "#35543a", "Menus, Orbs and UI", "objective, briefing and rescue-status panel backgrounds"),
  "ap-ui-honour-trophy-panel": wrap("ap-ui-honour-trophy-panel.jpg", "#4a4238", "Menus, Orbs and UI", "honour, trophy and alliance-progress panel backgrounds"),
  "ap-ui-results-panel": wrap("ap-ui-results-panel.jpg", "#31424a", "Menus, Orbs and UI", "run results, survival, trophy and escape outcome panels"),
  "ap-ui-alien-info-block": wrap("ap-ui-alien-info-block.jpg", "#5a4630", "Menus, Orbs and UI", "Alien world 7-second info block background"),
  "ap-ui-predator-info-block": wrap("ap-ui-predator-info-block.jpg", "#2d4a42", "Menus, Orbs and UI", "Predator and crossover 7-second info block backgrounds"),
  // --- Round 2: Backpack Weapons (Dec 15) ---
  "orb-pack-firearm": wrap("orb-pack-firearm.webp", "#26343a", "Backpack Weapons", "backpack weapon orb face, firearm class"),
  "orb-pack-bow": wrap("orb-pack-bow.webp", "#2d4a42", "Backpack Weapons", "backpack weapon orb face, bow class"),
  "orb-pack-spear": wrap("orb-pack-spear.webp", "#35543a", "Backpack Weapons", "backpack weapon orb face, spear class"),
  "orb-pack-blade": wrap("orb-pack-blade.webp", "#31424a", "Backpack Weapons", "backpack weapon orb face, blade class"),
  "orb-pack-blunt": wrap("orb-pack-blunt.webp", "#4a3b2a", "Backpack Weapons", "backpack weapon orb face, blunt class"),
  "orb-pack-staff": wrap("orb-pack-staff.webp", "#513f2d", "Backpack Weapons", "backpack weapon orb face, staff class"),
  "orb-pack-cane": wrap("orb-pack-cane.webp", "#3c4650", "Backpack Weapons", "backpack weapon orb face, cane class"),
  "orb-pack-saber": wrap("orb-pack-saber.webp", "#24382f", "Backpack Weapons", "backpack weapon orb face, energy saber class"),
  // --- Round 2: Portal Glow (Dec 15) ---
  "ap-r2-portal-glow-hive": wrap("ap-r2-portal-glow-hive.jpg", "#24382f", "Portal Glow", "glowing portal variant, hive destination"),
  "ap-r2-portal-glow-hunter": wrap("ap-r2-portal-glow-hunter.jpg", "#6b5636", "Portal Glow", "glowing portal variant, hunter destination"),
  "ap-r2-portal-glow-pyramid": wrap("ap-r2-portal-glow-pyramid.jpg", "#8aa0a8", "Portal Glow", "glowing portal variant, pyramid destination"),
  "ap-r2-portal-shimmer-centre": wrap("ap-r2-portal-shimmer-centre.jpg", "#31424a", "Portal Glow", "animated portal centre shimmer layer, all destinations"),
};

export const ALIEN_PREDATOR_WRAP_GROUPS = ['Alien World', 'Predator World', 'Crossover', 'Menus, Orbs and UI', 'Backpack Weapons', 'Portal Glow'];

/** Wrap for a surface ID — unknown IDs get safe slate, never white. */
export function alienPredatorWrapFor(surfaceId) {
  return ALIEN_PREDATOR_WRAPS[surfaceId] || { path: null, fallback: '#31424a', group: 'Menus, Orbs and UI', label: surfaceId };
}

/** Every surface ID in one package group, registry order. */
export function alienPredatorWrapKeysByGroup(group) {
  return Object.keys(ALIEN_PREDATOR_WRAPS).filter((key) => ALIEN_PREDATOR_WRAPS[key].group === group);
}

/** Round-2 backpack weapon orb face per weapon class. */
export const BACKPACK_WEAPON_FACES = {
  firearm: 'orb-pack-firearm', bow: 'orb-pack-bow', spear: 'orb-pack-spear',
  blade: 'orb-pack-blade', blunt: 'orb-pack-blunt', staff: 'orb-pack-staff',
  cane: 'orb-pack-cane', saber: 'orb-pack-saber',
};

/** Orb-face path for an equipped backpack weapon entry (or class
 *  string); unknown classes wear the blade face, never blank. */
export function backpackWeaponFacePath(entryOrClass) {
  const cls = typeof entryOrClass === 'string'
    ? entryOrClass
    : (entryOrClass && entryOrClass.meta && entryOrClass.meta.weaponClass) || 'blade';
  const surfaceId = BACKPACK_WEAPON_FACES[cls] || BACKPACK_WEAPON_FACES.blade;
  return alienPredatorWrapFor(surfaceId).path;
}
