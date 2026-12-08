// components/jupiter1/jupiter1Textures.jsx
// SHARED JUPITER 1 WRAP LOADING (graphics round, Merlin Dec 8, 2026).
//
// One hook per scene render: useJupiter1WrapTextures() loads the
// Jupiter 1 wrap textures ONCE (a single useTexture call for the
// whole set) and returns { catalogId: THREE.Texture }. Every texture
// is mirrored in every edge (the standing wrap rule) and sRGB, the
// FloorAvalon pattern (components/babel/FloorAvalon.jsx) — the same
// pattern as components/ships/shipTextures.jsx.
//
// A surface with no texture (a catalog miss) resolves to null — the
// renderer falls back to its plain procedural colour, so a missing
// graphic never blanks a mesh. The glow (emissive + scrolling,
// Mars 2 style) is NOT done here — it lands with the parallel build
// round; this module only loads the wraps.

'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { texturePath } from '../../lib/textures/catalog';
import {
  JUPITER1_WRAP_PLAN,
  jupiter1WrapTextureId,
  jupiter1Wrap3DSurfaces,
} from '../../lib/jupiter1/wraps';

/** Unique catalog ids for the Jupiter 1 3D surfaces, first-seen
 *  order. Menu graphics are DOM backgrounds (read through
 *  texturePath()) and are NOT loaded into the 3D scene. */
export function jupiter1CatalogIds() {
  const ids = [];
  for (const surface of jupiter1Wrap3DSurfaces()) {
    const id = jupiter1WrapTextureId(surface);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

/** Load the Jupiter 1 wrap textures once: { catalogId: THREE.Texture }.
 *  Missing paths resolve to null in the map (never a crash). */
export function useJupiter1WrapTextures() {
  const ids = useMemo(() => jupiter1CatalogIds(), []);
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

/** The loaded texture for a Jupiter 1 surface, or null (a catalog
 *  miss — the renderer falls back to plain colour). */
export function wrapTextureForJupiter1(textures, surface) {
  const id = jupiter1WrapTextureId(surface);
  if (!id) return null;
  return (textures && textures[id]) || null;
}
