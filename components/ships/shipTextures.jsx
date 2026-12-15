// components/ships/shipTextures.jsx
// SHARED SHIP WRAP LOADING (interiors/consoles round, Merlin Dec 8, 2026).
//
// One hook per ship render: useShipWrapTextures(ship, kind) loads
// that ship's wrap textures ONCE (a single useTexture call for the
// whole set) and returns { catalogId: THREE.Texture }. Every texture
// is mirrored in every edge (the standing wrap rule) and sRGB, the
// FloorAvalon pattern (components/babel/FloorAvalon.jsx).
//
// kind: 'exterior' (the dock meshes), 'interior' (the room
// geometry), 'all' (both — the interior scene, which also dresses
// the console bodies). A surface with no texture (real glass, or a
// catalog miss) resolves to null — the renderer falls back to its
// plain procedural colour, so a missing graphic never blanks a mesh.

'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { texturePath } from '../../lib/textures/catalog';
import { SHIP_GLOW_MASKS } from '../../lib/ships/glow-art';
import {
  SHIP_WRAP_PLAN,
  shipWrapTextureId,
  shipExteriorSurfaces,
  shipInteriorSurfaces,
} from '../../lib/ships/wraps';

/** Unique catalog ids for a ship's surfaces, first-seen order. */
export function shipCatalogIds(ship, kind = 'all') {
  const surfaces =
    kind === 'exterior'
      ? shipExteriorSurfaces(ship)
      : kind === 'interior'
        ? shipInteriorSurfaces(ship)
        : (SHIP_WRAP_PLAN[ship] || []).map((r) => r.surface);
  const ids = [];
  for (const surface of surfaces) {
    const id = shipWrapTextureId(ship, surface);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

/** Load a ship's wrap textures once: { catalogId: THREE.Texture }.
 *  Missing paths resolve to null in the map (never a crash). */
export function useShipWrapTextures(ship, kind = 'all') {
  const ids = useMemo(() => [...shipCatalogIds(ship, kind), ...Object.values(SHIP_GLOW_MASKS)], [ship, kind]);
  const urls = useMemo(
    () => ids.map((id) => texturePath(id)).filter(Boolean),
    [ids],
  );
  const loaded = useTexture(urls);
  return useMemo(() => {
    const map = {};
    const list = Array.isArray(loaded) ? loaded : [loaded];
    // urls filters out null paths, so list[i] lines up with the
    // ids whose path exists; ids with no path stay absent (null).
    let j = 0;
    for (const id of ids) {
      if (!texturePath(id)) continue;
      const tex = list[j];
      j += 1;
      if (!tex) continue;
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      map[id] = tex;
    }
    return map;
  }, [ids, loaded]);
}

/** The loaded texture for a ship surface, or null (real glass or a
 *  catalog miss — the renderer falls back to plain colour). */
export function wrapTextureFor(textures, ship, surface) {
  const id = shipWrapTextureId(ship, surface);
  if (!id) return null;
  return (textures && textures[id]) || null;
}

/** A cloned texture tiled every TILE_M metres, mirrored at every
 *  edge — the Blade Runner interior tile pattern (one tile per
 *  interior part, repeating every 4 m). The clone keeps the shared
 *  load intact while the repeat stays per-mesh.
 *
 *  MEMOISED (Dec 15 visual boost): clones are cached per source
 *  texture + tile counts, so a room's map and emissiveMap share
 *  ONE clone (the interior emissive lift), wall segments of the
 *  same size share, and re-renders never mint fresh GPU
 *  textures. The cache is bounded by the wrap plan's surfaces x
 *  the room model's distinct sizes. */
export const SHIP_INTERIOR_TILE_M = 4;

const tiledCache = new WeakMap();

export function tiledTexture(tex, widthM, heightM) {
  if (!tex) return null;
  const rx = Math.max(1, Math.round(widthM / SHIP_INTERIOR_TILE_M));
  const ry = Math.max(1, Math.round(heightM / SHIP_INTERIOR_TILE_M));
  let bySize = tiledCache.get(tex);
  if (!bySize) {
    bySize = new Map();
    tiledCache.set(tex, bySize);
  }
  const key = `${rx}x${ry}`;
  let t = bySize.get(key);
  if (!t) {
    t = tex.clone();
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    bySize.set(key, t);
  }
  return t;
}
