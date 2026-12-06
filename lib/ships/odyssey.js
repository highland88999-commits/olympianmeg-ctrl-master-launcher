// lib/ships/odyssey.js
// ODYSSEY'S END v1 — procedural CGI spec (Blade Runner / spacecraft
// push, Merlin Dec 6, 2026).
//
// The first long-range ship's exterior looks like the Odyssey's End
// concept image: glass bow dome with the orange ring inside, big
// rotating habitat ring mid-ship, exposed glowing orange reactor-core
// section, engine ring with bright exhaust, long spine, dark hull
// with visible decks, small escort ships. The image is design
// reference only — it is NOT shipped as a texture; the ship is
// procedural CGI, built fresh per part.
//
// This module is the pure spec: part list with geometry, size and
// material — no THREE, no DOM, node-safe. components/ships/
// OdysseyShip.jsx renders it. Ship forward is -X (bow at -X,
// engines at +X). All lengths in metres; the ship is 340 m long.
//
// Blue flame: engine exhaust is BLUE flame (Merlin's rule) — the
// image shows white exhaust, the build uses blue. From inside the
// ship you see space out the FRONT — the bow dome is glass, and
// the forward-decks section has the front viewport.

/** Hull length in metres (matches the catalogue entry). */
export const ODYSSEY_LENGTH_M = 340;

/** Hull plating note from the concept image. */
export const ODYSSEY_HULL_NOTE = 'NULL PLATING: REINFORCED QUANTUM-TITANIUM ALLOY WITH ABLATIVE CERAMIC COATING';

/** Engine exhaust colour — blue flame, always. */
export const EXHAUST_COLOR = '#3f8cff';

/** Reactor-core glow colour — exposed orange core. */
export const REACTOR_COLOR = '#ff7a1a';

/** Bow-dome ring colour — the orange ring inside the glass dome. */
export const BOW_RING_COLOR = '#ff8c2e';

/**
 * The exterior parts, bow to stern. Each part names its geometry
 * (a three.js primitive the renderer maps to a mesh), its centre
 * on the ship's X axis, its size, and its material. `section` is
 * the walkable interior section that matches this exterior part.
 */
export const ODYSSEY_PARTS = Object.freeze([
  Object.freeze({
    id: 'bow-dome', section: 'bow-dome', geometry: 'sphere', position: [-158, 0, 0],
    size: { radius: 26 }, material: 'glass',
    note: 'Glass bow dome — see space out the front from inside',
  }),
  Object.freeze({
    id: 'bow-ring', section: 'bow-dome', geometry: 'torus', position: [-146, 0, 0],
    size: { radius: 19, tube: 1.6 }, material: 'bow-ring',
    note: 'Orange ring inside the glass dome',
  }),
  Object.freeze({
    id: 'forward-hull', section: 'forward-decks', geometry: 'box', position: [-105, 0, 0],
    size: { width: 90, height: 30, depth: 34 }, material: 'hull-dark',
    note: 'Dark hull with visible decks',
  }),
  Object.freeze({
    id: 'habitat-ring', section: 'habitat-ring', geometry: 'torus', position: [-20, 0, 0],
    size: { radius: 44, tube: 6 }, material: 'hull-dark',
    note: 'Big rotating habitat ring mid-ship — spins about the spine',
    rotates: true,
  }),
  Object.freeze({
    id: 'habitat-ring-spokes', section: 'habitat-ring', geometry: 'box', position: [-20, 0, 0],
    size: { width: 6, height: 88, depth: 6 }, material: 'hull-dark',
    note: 'Spokes joining the habitat ring to the spine',
    rotates: true,
  }),
  Object.freeze({
    id: 'spine', section: 'spine', geometry: 'cylinder', position: [10, 0, 0],
    size: { radius: 4, length: 220 }, material: 'hull-dark',
    note: 'Long spine joining bow, ring and core',
  }),
  Object.freeze({
    id: 'reactor-core', section: 'reactor-core', geometry: 'cylinder', position: [70, 0, 0],
    size: { radius: 17, length: 62 }, material: 'reactor',
    note: 'Exposed glowing orange reactor-core section',
  }),
  Object.freeze({
    id: 'reactor-frame', section: 'reactor-core', geometry: 'torus', position: [70, 0, 0],
    size: { radius: 20, tube: 1.2 }, material: 'hull-dark',
    note: 'Frame ribs around the exposed core',
  }),
  Object.freeze({
    id: 'engine-ring', section: 'engine-ring', geometry: 'torus', position: [140, 0, 0],
    size: { radius: 32, tube: 5 }, material: 'hull-dark',
    note: 'Engine ring at the stern',
  }),
  Object.freeze({
    id: 'exhaust', section: 'engine-ring', geometry: 'cone', position: [168, 0, 0],
    size: { radius: 22, length: 46 }, material: 'exhaust',
    note: 'Blue flame exhaust',
  }),
  Object.freeze({
    id: 'escort-1', section: 'forward-decks', geometry: 'box', position: [-60, -38, 46],
    size: { width: 14, height: 3, depth: 6 }, material: 'hull-dark',
    note: 'Small escort ship alongside',
  }),
  Object.freeze({
    id: 'escort-2', section: 'spine', geometry: 'box', position: [30, 40, -52],
    size: { width: 14, height: 3, depth: 6 }, material: 'hull-dark',
    note: 'Small escort ship alongside',
  }),
]);

/** The part spec for an id, or null. */
export function odysseyPartById(id) {
  if (typeof id !== 'string') return null;
  return ODYSSEY_PARTS.find((p) => p.id === id) || null;
}

/** The parts that rotate (habitat ring + spokes). */
export function odysseyRotatingParts() {
  return ODYSSEY_PARTS.filter((p) => p.rotates);
}

/**
 * Walkable interior sections — one per exterior part family, so the
 * interior matches the exterior (coordinator default, flagged).
 * The bow-dome section is glass forward: space out the front.
 */
export const ODYSSEY_SECTIONS = Object.freeze([
  Object.freeze({ id: 'bow-dome', label: 'Bow Dome', viewport: 'front', note: 'Glass forward — space out the front' }),
  Object.freeze({ id: 'forward-decks', label: 'Forward Decks', viewport: 'side', note: 'Visible decks from the image' }),
  Object.freeze({ id: 'habitat-ring', label: 'Habitat Ring', viewport: 'ring', note: 'Rotating living quarters' }),
  Object.freeze({ id: 'spine', label: 'Spine Corridor', viewport: 'none', note: 'The long walk between sections' }),
  Object.freeze({ id: 'reactor-core', label: 'Reactor Core', viewport: 'core', note: 'The glowing orange core, behind shielding' }),
  Object.freeze({ id: 'engine-ring', label: 'Engine Ring', viewport: 'aft', note: 'Blue flame out the stern' }),
]);

/** The interior section for an id, or null. */
export function odysseySectionById(id) {
  if (typeof id !== 'string') return null;
  return ODYSSEY_SECTIONS.find((s) => s.id === id) || null;
}
