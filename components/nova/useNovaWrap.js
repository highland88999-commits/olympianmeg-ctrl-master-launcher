// components/nova/useNovaWrap.js — load a catalog wrap, mirrored in
// every edge (Merlin's wrap law). Imperative load, no Suspense: the
// surface wears its tint until the wrap arrives, so nothing blocks.
'use client';

import { useEffect, useState } from 'react';
import * as THREE from 'three';

const cache = new Map();

export function useNovaWrap(path, repeatX = 1, repeatY = 1) {
  const key = `${path}|${repeatX}|${repeatY}`;
  const [tex, setTex] = useState(() => cache.get(key) || null);
  useEffect(() => {
    if (cache.has(key)) {
      setTex(cache.get(key));
      return;
    }
    let alive = true;
    new THREE.TextureLoader().load(
      path,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = THREE.MirroredRepeatWrapping;
        t.wrapT = THREE.MirroredRepeatWrapping;
        t.repeat.set(repeatX, repeatY);
        t.anisotropy = 4;
        cache.set(key, t);
        if (alive) setTex(t);
      },
      undefined,
      () => {}
    );
    return () => {
      alive = false;
    };
  }, [key, path, repeatX, repeatY]);
  return tex;
}
