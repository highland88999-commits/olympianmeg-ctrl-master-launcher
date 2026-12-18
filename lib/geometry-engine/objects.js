// lib/geometry-engine/objects.js — pure catalogs + image-extrusion math
// for the Geometry Engine. No THREE, no DOM: unit-testable.
//
// Root cause of the old black canvas (Dec 17, 2026 audit): the page
// rendered a black div until the auth session resolved, but the scene
// effect ran once on first mount while that gate was still up —
// canvasContainerRef.current was null, the effect returned before
// creating any scene, and it never re-ran. Shape buttons called
// window.createNewGeometry, which was only assigned inside that same
// dead effect, so they did nothing. The rewrite renders the canvas
// unconditionally, builds the scene in an effect keyed on the canvas,
// and keeps every action in React state — no window globals, no auth
// gate in front of a local tool.

import { OBJECT_TYPES } from '../dream-engine/schema.js';

export const PRIMITIVES = Object.freeze([
  { id: 'sphere', label: 'Sphere' },
  { id: 'cube', label: 'Cube' },
  { id: 'torus', label: 'Torus' },
  { id: 'knot', label: 'Torus Knot' },
  { id: 'cylinder', label: 'Cylinder' },
  { id: 'cone', label: 'Cone' },
  { id: 'icosahedron', label: 'Icosahedron' },
  { id: 'octahedron', label: 'Octahedron' },
  { id: 'dodecahedron', label: 'Dodecahedron' },
  { id: 'tetrahedron', label: 'Tetrahedron' },
  { id: 'capsule', label: 'Capsule' },
  { id: 'ring', label: 'Ring' },
  { id: 'plane', label: 'Plane' },
  { id: 'pyramid', label: 'Pyramid' },
]);

/** Every Olympus object archetype (the Dream Engine lexicon shapes). */
export const OLYMPUS_OBJECTS = Object.freeze(
  OBJECT_TYPES.map((id) => ({
    id,
    label: id.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
  })),
);

export function searchObjects(query) {
  const q = String(query || '').trim().toLowerCase();
  const all = [
    ...PRIMITIVES.map((p) => ({ ...p, kind: 'primitive' })),
    ...OLYMPUS_OBJECTS.map((o) => ({ ...o, kind: 'object' })),
  ];
  if (!q) return all;
  return all.filter((o) => o.id.includes(q) || o.label.toLowerCase().includes(q));
}

/** Search the full graphics catalog (lib/textures/catalog.js entries). */
export function searchCatalog(entries, query, limit = 60) {
  const q = String(query || '').trim().toLowerCase();
  const list = Array.isArray(entries) ? entries : [];
  const hits = q
    ? list.filter((e) => `${e.id} ${e.name} ${e.use || ''}`.toLowerCase().includes(q))
    : list;
  return hits.slice(0, limit);
}

/**
 * Turn an image grid into extruded cells. Honest method: this is a
 * silhouette + brightness-depth extrusion, NOT a true 3D
 * reconstruction — a photo has no hidden back side to recover. Cells
 * where alpha is low (or, for opaque photos, where brightness is near
 * the background estimate) are dropped; remaining cells extrude by
 * brightness so bright parts stand taller.
 *
 * @param {Uint8ClampedArray|number[]} rgba row-major RGBA, w*h*4
 * @returns {{x:number,y:number,depth:number,r:number,g:number,b:number}[]}
 *   x/y in grid units centred on 0, depth 0.15..1
 */
export function imageGridToCells(rgba, w, h, opts = {}) {
  const alphaThreshold = opts.alphaThreshold ?? 40;
  const maxCells = opts.maxCells ?? 6000;
  if (!rgba || w < 1 || h < 1 || rgba.length < w * h * 4) return [];
  // Background estimate for opaque images: corner average.
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  let bg = [0, 0, 0]; let bgAlpha = 0;
  for (const c of corners) {
    bg[0] += rgba[c * 4]; bg[1] += rgba[c * 4 + 1]; bg[2] += rgba[c * 4 + 2];
    bgAlpha += rgba[c * 4 + 3];
  }
  bg = bg.map((v) => v / 4); bgAlpha /= 4;
  const opaque = bgAlpha > 200;
  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = rgba[i]; const g = rgba[i + 1]; const b = rgba[i + 2]; const a = rgba[i + 3];
      if (a < alphaThreshold) continue;
      if (opaque) {
        const dist = Math.hypot(r - bg[0], g - bg[1], b - bg[2]);
        if (dist < 28) continue; // background-coloured: part of the backdrop
      }
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      cells.push({
        x: x - (w - 1) / 2,
        y: (h - 1) / 2 - y,
        depth: 0.15 + lum * 0.85,
        r, g, b,
      });
      if (cells.length >= maxCells) return cells;
    }
  }
  return cells;
}

/** Orbit camera position from spherical angles — drag right orbits right. */
export function orbitPosition(theta, phi, radius, target = { x: 0, y: 0, z: 0 }) {
  const sp = Math.sin(phi);
  return {
    x: target.x + radius * sp * Math.sin(theta),
    y: target.y + radius * Math.cos(phi),
    z: target.z + radius * sp * Math.cos(theta),
  };
}

export function clampPhi(phi) {
  return Math.min(2.9, Math.max(0.25, phi));
}
export function clampRadius(r) {
  return Math.min(16, Math.max(2.2, r));
}
