// lib/blade-runner/zombies-wraps.js — Blade Runner ZOMBIES wrap registry.
//
// Every graphics surface for the mode, keyed by surface id, with its
// delivered texture path and a fallback material so the scene renders
// correctly while art loads or if a file ever goes missing. The 42
// Graphics Muse surfaces landed Dec 12, 2026 (verified 42/42 against
// the filled map): wraps/sheets/banners are .jpg, the menu row,
// backpack icon sheet and orb-face sheets are .webp. Art location:
//   public/textures/blade-runner/zombies/<surface-id>.<ext>
// served as /textures/blade-runner/zombies/<surface-id>.<ext>.
// Sliced faces/icons (orb sheets, backpack icons) sit beside them.
//
// Fallback law: tinted darks and corporate reds/teals — NEVER white
// (an unloaded face must not flash white) and NEVER magenta (magenta
// in this world means "wrap me", i.e. a missing-texture marker).
// Pure, node-safe: specs only, no three.js.

export const BRZ_TEXTURE_DIR = '/textures/blade-runner/zombies';
export const BRZ_TEXTURE_FILE_DIR = 'public/textures/blade-runner/zombies';

// repeat: how the texture tiles on its surface. Architectural surfaces
// mirror-tile (wrap rule: mirrored in every edge); character, icon and
// UI surfaces clamp 1x1 so a face/banner never tiles.
function spec(id, group, fallback, repeat = { x: 1, y: 1 }, tiling = 'clamp', ext = 'jpg') {
  return Object.freeze({
    id,
    group,
    ext,
    path: `${BRZ_TEXTURE_DIR}/${id}.${ext}`,
    filePath: `${BRZ_TEXTURE_FILE_DIR}/${id}.${ext}`,
    fallback: Object.freeze({
      color: fallback.color,
      emissive: fallback.emissive || '#120a0a',
      emissiveIntensity: fallback.emissiveIntensity ?? 0.12,
      roughness: fallback.roughness ?? 0.85,
      metalness: fallback.metalness ?? 0.1,
      transparent: fallback.transparent === true,
      opacity: fallback.opacity ?? 1,
    }),
    repeat: Object.freeze({ ...repeat }),
    tiling, // 'mirrored-repeat' | 'clamp'
  });
}

const BUILDING = [
  spec('brz-building-tower-facade', 'building', { color: '#23262b', roughness: 0.7, metalness: 0.35 }, { x: 2, y: 6 }, 'mirrored-repeat'),
  spec('brz-building-tower-crown', 'building', { color: '#2b2e33', emissive: '#3d0d10', emissiveIntensity: 0.35, roughness: 0.6, metalness: 0.4 }, { x: 2, y: 1 }, 'mirrored-repeat'),
  spec('brz-building-window-band', 'building', { color: '#1a2027', emissive: '#274b57', emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.5 }, { x: 4, y: 6 }, 'mirrored-repeat'),
  spec('brz-building-podium-facade', 'building', { color: '#2e2a26', roughness: 0.9, metalness: 0.05 }, { x: 2, y: 1 }, 'mirrored-repeat'),
  spec('brz-building-portal-surround', 'building', { color: '#3a3d42', emissive: '#571016', emissiveIntensity: 0.45, roughness: 0.55, metalness: 0.45 }),
  // Umbrella mark: corporate red on bone (never pure white).
  spec('brz-building-umbrella-mark', 'building', { color: '#8e1f26', emissive: '#4a0d12', emissiveIntensity: 0.55, roughness: 0.5, metalness: 0.2 }),
  spec('brz-building-signage-band', 'building', { color: '#191b1f', emissive: '#7a1a20', emissiveIntensity: 0.7, roughness: 0.45, metalness: 0.3 }, { x: 2, y: 1 }, 'mirrored-repeat'),
  spec('brz-building-lobby-walls', 'building', { color: '#3d3a34', roughness: 0.8, metalness: 0.1 }, { x: 3, y: 1 }, 'mirrored-repeat'),
  spec('brz-building-lobby-floor', 'building', { color: '#26241f', roughness: 0.4, metalness: 0.35 }, { x: 4, y: 4 }, 'mirrored-repeat'),
  spec('brz-building-lab-walls', 'building', { color: '#31403f', emissive: '#12302c', emissiveIntensity: 0.25, roughness: 0.75, metalness: 0.15 }, { x: 3, y: 1 }, 'mirrored-repeat'),
  spec('brz-building-lab-floor', 'building', { color: '#1f2a29', roughness: 0.45, metalness: 0.3 }, { x: 4, y: 4 }, 'mirrored-repeat'),
  spec('brz-building-spawn-door', 'building', { color: '#33373c', emissive: '#571016', emissiveIntensity: 0.3, roughness: 0.6, metalness: 0.5 }),
  // Spawn dark: the black mouth zombies emerge from — tinted, not pure black.
  spec('brz-building-spawn-dark', 'building', { color: '#0d0f12', emissive: '#160708', emissiveIntensity: 0.08, roughness: 1, metalness: 0 }),
  spec('brz-building-rooftop', 'building', { color: '#24262a', roughness: 0.95, metalness: 0.05 }, { x: 3, y: 3 }, 'mirrored-repeat'),
  spec('brz-building-barricade-props', 'building', { color: '#4a3b28', roughness: 0.95, metalness: 0.05 }, { x: 2, y: 1 }, 'mirrored-repeat'),
];

const ZOMBIES = [
  spec('brz-zombie-slow-civilians', 'zombie', { color: '#4c4a3d', roughness: 0.95 }),
  spec('brz-zombie-slow-staff', 'zombie', { color: '#c9c2b2', roughness: 0.9 }),
  spec('brz-zombie-slow-heavy', 'zombie', { color: '#3e3a33', roughness: 1 }),
  spec('brz-zombie-fast-runners', 'zombie', { color: '#5a4038', emissive: '#2a0f0c', emissiveIntensity: 0.2, roughness: 0.9 }),
  spec('brz-zombie-fast-alpha', 'zombie', { color: '#2f2326', emissive: '#571016', emissiveIntensity: 0.4, roughness: 0.85 }),
  spec('brz-zombie-emergence', 'zombie', { color: '#1c1e20', emissive: '#12302c', emissiveIntensity: 0.3, transparent: true, opacity: 0.85 }),
  spec('brz-zombie-soul-wisp', 'zombie', { color: '#7fb5a8', emissive: '#2c6b5e', emissiveIntensity: 0.9, transparent: true, opacity: 0.7 }),
  spec('brz-zombie-horde-silhouette', 'zombie', { color: '#14161a', roughness: 1, transparent: true, opacity: 0.9 }),
];

const BODY = [
  spec('brz-zombie-face-civilian', 'zombie-body', { color: '#7d8a6d', roughness: 0.9 }),
  spec('brz-zombie-face-staff', 'zombie-body', { color: '#8a8d7d', roughness: 0.9 }),
  spec('brz-zombie-face-heavy', 'zombie-body', { color: '#6d7a5d', roughness: 0.95 }),
  spec('brz-zombie-face-runner', 'zombie-body', { color: '#7d8a6d', roughness: 0.9 }),
  spec('brz-zombie-face-alpha', 'zombie-body', { color: '#5d6a5d', roughness: 0.9 }),
  spec('brz-zombie-skin', 'zombie-body', { color: '#7d8a6d', roughness: 0.95 }, { x: 2, y: 2 }, 'mirrored-repeat'),
  spec('brz-zombie-cloth-civilian', 'zombie-body', { color: '#4c4a3d', roughness: 0.95 }, { x: 2, y: 2 }, 'mirrored-repeat'),
  spec('brz-zombie-cloth-staff', 'zombie-body', { color: '#c9c2b2', roughness: 0.9 }, { x: 2, y: 2 }, 'mirrored-repeat'),
  spec('brz-zombie-cloth-heavy', 'zombie-body', { color: '#3e3a33', roughness: 1 }, { x: 2, y: 2 }, 'mirrored-repeat'),
  spec('brz-zombie-cloth-runner', 'zombie-body', { color: '#5a4038', roughness: 0.9 }, { x: 2, y: 2 }, 'mirrored-repeat'),
  spec('brz-zombie-cloth-alpha', 'zombie-body', { color: '#2f2326', roughness: 0.85 }, { x: 2, y: 2 }, 'mirrored-repeat'),
  spec('brz-zombie-hands', 'zombie-body', { color: '#7d8a6d', roughness: 0.9 }),
];

const HORNS = [
  spec('brz-horn-damage', 'horn', { color: '#8e1f26', emissive: '#571016', emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.3 }),
  spec('brz-horn-shield', 'horn', { color: '#2c5f6e', emissive: '#123845', emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.3 }),
  spec('brz-horn-health', 'horn', { color: '#2e6b3e', emissive: '#123d20', emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.3 }),
  spec('brz-horn-speed', 'horn', { color: '#b57a1e', emissive: '#5e3c0c', emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.3 }),
  spec('brz-horn-points', 'horn', { color: '#a8892c', emissive: '#57450f', emissiveIntensity: 0.65, roughness: 0.35, metalness: 0.45 }),
  spec('brz-horn-stamina', 'horn', { color: '#6b4a8e', emissive: '#341c4d', emissiveIntensity: 0.6, roughness: 0.4, metalness: 0.3 }),
  spec('brz-horn-backpack-icons', 'horn', { color: '#26262b', emissive: '#17171c', emissiveIntensity: 0.2, roughness: 0.7 }, { x: 1, y: 1 }, 'clamp', 'webp'),
  spec('brz-horn-drop-ring', 'horn', { color: '#a8892c', emissive: '#57450f', emissiveIntensity: 0.8, transparent: true, opacity: 0.85 }),
];

const UI = [
  spec('brz-ui-mode-banner', 'ui', { color: '#1c1e24', emissive: '#3d0d10', emissiveIntensity: 0.4, roughness: 0.7 }),
  spec('brz-ui-menu-row', 'ui', { color: '#23252b', roughness: 0.75 }, { x: 1, y: 1 }, 'clamp', 'webp'),
  spec('brz-ui-god-menu-banner', 'ui', { color: '#2b2118', emissive: '#57450f', emissiveIntensity: 0.4, roughness: 0.7 }),
  spec('brz-ui-loading-art', 'ui', { color: '#171a20', emissive: '#12302c', emissiveIntensity: 0.3, roughness: 0.8 }),
  spec('brz-ui-wave-banner', 'ui', { color: '#1e2a2c', emissive: '#123845', emissiveIntensity: 0.45, roughness: 0.7 }),
  spec('brz-ui-fast-wave-banner', 'ui', { color: '#331417', emissive: '#7a1a20', emissiveIntensity: 0.65, roughness: 0.7 }),
  spec('brz-ui-points-counter', 'ui', { color: '#26200f', emissive: '#57450f', emissiveIntensity: 0.5, roughness: 0.7 }),
  spec('brz-ui-results-panel', 'ui', { color: '#20222a', roughness: 0.75 }),
  spec('brz-ui-orb-sheet-mode', 'ui', { color: '#1f2126', roughness: 0.75 }, { x: 1, y: 1 }, 'clamp', 'webp'),
  spec('brz-ui-orb-sheet-backpack', 'ui', { color: '#26221c', roughness: 0.75 }, { x: 1, y: 1 }, 'clamp', 'webp'),
  spec('brz-ui-info-block', 'ui', { color: '#1d2026', roughness: 0.8 }),
];

const ALL = [...BUILDING, ...ZOMBIES, ...BODY, ...HORNS, ...UI];

/** Registry keyed by surface id: {id, group, path, filePath, fallback, repeat, tiling}. */
export const BRZ_WRAPS = Object.freeze(Object.fromEntries(ALL.map((s) => [s.id, s])));
export const ZOMBIE_WRAPS = BRZ_WRAPS; // alias for scene-side naming
export const BRZ_SURFACE_IDS = Object.freeze(ALL.map((s) => s.id));
export const BRZ_SURFACE_GROUPS = Object.freeze(['building', 'zombie', 'zombie-body', 'horn', 'ui']);

// Sliced circle-orb faces (from brz-ui-orb-sheet-mode 2x2 and
// brz-ui-orb-sheet-backpack two-face sheet; discs centred in even
// cells, sliced build-side Dec 12, 2026).
export const BRZ_ORB_FACES = Object.freeze({
  points: `${BRZ_TEXTURE_DIR}/brz-orb-points.webp`,
  wave: `${BRZ_TEXTURE_DIR}/brz-orb-wave.webp`,
  horn: `${BRZ_TEXTURE_DIR}/brz-orb-horn.webp`,
  base: `${BRZ_TEXTURE_DIR}/brz-orb-base.webp`,
  backpack: `${BRZ_TEXTURE_DIR}/brz-orb-backpack.webp`,
  fullscreen: `${BRZ_TEXTURE_DIR}/brz-orb-fullscreen.webp`,
});

// Sliced backpack icons per horn (from brz-horn-backpack-icons 2x3:
// damage/shield/health top, speed/points/stamina bottom).
export const BRZ_HORN_ICONS = Object.freeze({
  damage: `${BRZ_TEXTURE_DIR}/brz-horn-icon-damage.webp`,
  shield: `${BRZ_TEXTURE_DIR}/brz-horn-icon-shield.webp`,
  health: `${BRZ_TEXTURE_DIR}/brz-horn-icon-health.webp`,
  speed: `${BRZ_TEXTURE_DIR}/brz-horn-icon-speed.webp`,
  points: `${BRZ_TEXTURE_DIR}/brz-horn-icon-points.webp`,
  stamina: `${BRZ_TEXTURE_DIR}/brz-horn-icon-stamina.webp`,
});

// Menu-row art also lives at the established program-menu path.
export const BRZ_MENU_ROW_PATH = '/images/menu/programs/blade-runner-zombies.webp';

export function wrapForSurface(id) {
  return BRZ_WRAPS[id] || null;
}

export function wrapsByGroup(group) {
  return ALL.filter((s) => s.group === group);
}

/** True when a hex is white/near-white or magenta — both banned fallbacks. */
export function isBannedFallbackColor(hex) {
  if (typeof hex !== 'string') return true;
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return true;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const nearWhite = r >= 240 && g >= 240 && b >= 240;
  const magenta = r >= 200 && g <= 80 && b >= 200;
  return nearWhite || magenta;
}

export function allFallbacksLegal() {
  return ALL.every((s) => !isBannedFallbackColor(s.fallback.color)
    && !isBannedFallbackColor(s.fallback.emissive));
}
