// components/jupiter1/jupiter1Textures.jsx
// SHARED JUPITER 1 WRAP LOADING (graphics round, Merlin Dec 8, 2026;
// crash fix, Dec 8, 2026).
//
// One hook per scene render: useJupiter1WrapTextures() loads the
// Jupiter 1 wrap textures ONCE and returns { catalogId: THREE.Texture }.
// Every texture is mirrored in every edge (the standing wrap rule) and
// sRGB, the FloorAvalon pattern (components/babel/FloorAvalon.jsx) — the
// same pattern as components/ships/shipTextures.jsx.
//
// CRASH FIX (Dec 8, 2026): this loader used drei's useTexture, an R3F
// hook that only works INSIDE <Canvas> — but Jupiter1Scene calls it at
// the top of the scene component, OUTSIDE the Canvas (the Canvas starts
// further down that file), so /jupiter-1 crashed on render with "R3F:
// Hooks can only be used within the Canvas component!". The loader now
// uses a plain THREE.TextureLoader + a module-level cache — no R3F
// hooks at all — so it is safe to call anywhere, inside or outside the
// Canvas. Textures arrive asynchronously: the first paint wears the
// plain procedural colours, then the wraps pop in once loaded.
//
// A surface with no texture (a catalog miss) resolves to null — the
// renderer falls back to its plain procedural colour, so a missing
// graphic never blanks a mesh. The glow (emissive + scrolling,
// Mars 2 style) is NOT done here — it lands with the parallel build
// round; this module only loads the wraps.

'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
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

/** Module-level cache: one THREE.Texture per URL for the life of the
 *  page, so remounts and re-renders never reload a wrap. */
const textureCache = new Map();
const pendingLoads = new Map();

function prepareTexture(tex) {
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Load one wrap URL (cached); a failed load resolves to null, so a
 *  missing file never crashes the scene. */
function loadWrapTexture(url) {
  if (textureCache.has(url)) return Promise.resolve(textureCache.get(url));
  if (pendingLoads.has(url)) return pendingLoads.get(url);
  const p = new THREE.TextureLoader().loadAsync(url).then(
    (tex) => {
      pendingLoads.delete(url);
      const prepared = prepareTexture(tex);
      textureCache.set(url, prepared);
      return prepared;
    },
    () => {
      pendingLoads.delete(url);
      return null;
    },
  );
  pendingLoads.set(url, p);
  return p;
}

/** Load the Jupiter 1 wrap textures once: { catalogId: THREE.Texture }.
 *  Empty until the loads resolve, then populated — the scene falls back
 *  to plain procedural colours while they load. Safe to call outside
 *  <Canvas>: no R3F hooks are used anywhere in this module. */
export function useJupiter1WrapTextures() {
  const ids = useMemo(() => jupiter1CatalogIds(), []);
  const [textures, setTextures] = useState({});
  useEffect(() => {
    let cancelled = false;
    const entries = ids
      .map((id) => ({ id, url: texturePath(id) }))
      .filter((entry) => entry.url);
    if (entries.length === 0) return undefined;
    Promise.all(entries.map((entry) => loadWrapTexture(entry.url))).then((loaded) => {
      if (cancelled) return;
      const map = {};
      entries.forEach((entry, i) => {
        if (loaded[i]) map[entry.id] = loaded[i];
      });
      setTextures(map);
    });
    return () => {
      cancelled = true;
    };
  }, [ids]);
  return textures;
}

/** The loaded texture for a Jupiter 1 surface, or null (a catalog
 *  miss — the renderer falls back to plain colour). */
export function wrapTextureForJupiter1(textures, surface) {
  const id = jupiter1WrapTextureId(surface);
  if (!id) return null;
  return (textures && textures[id]) || null;
}
