// components/hub/hubTextures.jsx
// SHARED HUB + CHRISTMAS WRAP LOADING (graphics round, Merlin Dec 8, 2026).
//
// One hook per scene render: useHubWrapTextures(zips) loads the hub wrap
// textures ONCE (a single useTexture call for the set) and returns
// { catalogId: THREE.Texture }. Every texture is mirrored in every edge
// (the standing wrap rule) and sRGB, the FloorAvalon pattern
// (components/babel/FloorAvalon.jsx) — the same pattern as
// components/jupiter1/jupiter1Textures.jsx.
//
// A surface with no texture (a catalog miss) resolves to null — the
// renderer falls back to its plain procedural colour, so a missing
// graphic never blanks a mesh.
//
// The glow is applied where the texture is USED, not here: a glowing
// surface passes the same texture as emissiveMap (emissive white, or
// the tint colour when the row is tinted) at the row's emissiveIntensity
// (PLANET_SURFACE_EMISSIVE_INTENSITY when the row says 0.6, the
// material's existing intensity when the row says null). Basic
// materials are already unlit — the map itself is the light. See
// lib/hub/wraps.js for the per-surface glow/tint metadata.

'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { texturePath } from '../../lib/textures/catalog';
import {
  HUB_WRAP_PLAN,
  hubWrapTextureId,
  hubWrap3DSurfaces,
  hubWrapRow,
} from '../../lib/hub/wraps';

/** Unique catalog ids for the hub 3D surfaces in the given zips
 *  (or all hub 3D surfaces when zips is omitted), first-seen order.
 *  Menu graphics are DOM backgrounds (read through texturePath())
 *  and are NOT loaded into the 3D scene. */
export function hubCatalogIds(zips) {
  const ids = [];
  const surfaces = zips
    ? HUB_WRAP_PLAN.filter((r) => r.type === '3d' && zips.includes(r.zip)).map((r) => r.surface)
    : hubWrap3DSurfaces();
  for (const surface of surfaces) {
    const id = hubWrapTextureId(surface);
    if (id && !ids.includes(id)) ids.push(id);
  }
  return ids;
}

/** Load the hub wrap textures once: { catalogId: THREE.Texture }.
 *  Missing paths resolve to null in the map (never a crash). Pass
 *  the zips the component actually needs (e.g. ['hub-rings.zip'])
 *  so it does not load the whole hub set. */
export function useHubWrapTextures(zips) {
  const ids = useMemo(() => hubCatalogIds(zips), [zips]);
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

/** The loaded texture for a hub surface, or null (a catalog miss —
 *  the renderer falls back to plain colour). */
export function wrapTextureForHub(textures, surface) {
  const id = hubWrapTextureId(surface);
  if (!id) return null;
  return (textures && textures[id]) || null;
}

/** The plan row for a hub surface (glow / tint / emissiveIntensity),
 *  or null. Re-exported here so R3F components read the metadata
 *  from one place. */
export function hubRowForSurface(surface) {
  return hubWrapRow(surface);
}
