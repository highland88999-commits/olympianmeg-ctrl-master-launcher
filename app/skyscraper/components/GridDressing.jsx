'use client';
import { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { GRID_TILES, GRID_LINE, RAMP } from '@/lib/skyscraper/grid-dressing';

// Grid dressing (Merlin Dec 20 2026): one catalog graphic per
// object type fills the grid as its pattern — floor, sky, road,
// tunnel, structures, lamps, blocks. Slight tint over the tiles
// (subtle, art never washed), tiles faint-glow (emissiveMap is
// the tile itself at low intensity), reflective finish so the
// grid lines' light reflects off them. MirroredRepeatWrapping on
// BOTH axes: tiles flow seamlessly tile to tile, mirrored every
// edge, no seams, no repeat breaks. The skyscraper itself keeps
// its own face — this dresses the grid around it.
const cache = new Map();
export function tileMaterial(type, opts = {}) {
  const tile = GRID_TILES[type] || GRID_TILES.floor;
  const rx = opts.repeatX || 1, ry = opts.repeatY || 1;
  const tint = opts.tint || tile.tint;
  const key = `${type}|${rx}x${ry}|${tint}|${opts.side || 'front'}|${opts.opacity ?? 1}`;
  if (cache.has(key)) return cache.get(key);
  const tex = new THREE.TextureLoader().load(tile.file);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex, // the tile itself faint-glows
    emissive: new THREE.Color(tint),
    emissiveIntensity: opts.emissiveIntensity ?? tile.emissiveIntensity,
    color: new THREE.Color(tint), // slight tint over the art
    roughness: tile.roughness, // reflective: line-light specular
    metalness: tile.metalness,
    side: opts.side || THREE.FrontSide,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity ?? 1,
  });
  mat.userData.shared = true;
  cache.set(key, mat);
  return mat;
}
export function useTileMaterial(type, opts) {
  const key = JSON.stringify(opts || {});
  return useMemo(() => tileMaterial(type, opts), [type, key]); // eslint-disable-line
}

// Grid lines are the light sources. Emissive core strips on every
// block line + wide faint additive streaks beside them — the
// lines' light reflecting off the reflective tiles, approximated
// with two instanced draws and zero added real lights.
export function GridLightLines({ realm = 'surface', extent = 2000, y = 0.06 }) {
  const line = GRID_LINE[realm] || GRID_LINE.surface;
  const coreRef = useRef();
  const streakRef = useRef();
  const transforms = useMemo(() => {
    const out = [];
    for (let d = -extent; d <= extent; d += GRID_LINE.spacing) {
      out.push({ pos: [0, y, d], scale: [extent * 2, 1, line.coreWidth] });
      out.push({ pos: [d, y, 0], scale: [line.coreWidth, 1, extent * 2] });
    }
    return out;
  }, [extent, y, line.coreWidth]);
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    transforms.forEach((t, i) => {
      dummy.position.set(...t.pos);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(...t.scale);
      dummy.updateMatrix();
      if (coreRef.current) coreRef.current.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(
        t.scale[0] > t.scale[2] ? t.scale[0] : line.streakWidth, 1,
        t.scale[2] > t.scale[0] ? t.scale[2] : line.streakWidth);
      dummy.position.y = y - 0.02;
      dummy.updateMatrix();
      if (streakRef.current) streakRef.current.setMatrixAt(i, dummy.matrix);
    });
    if (coreRef.current) coreRef.current.instanceMatrix.needsUpdate = true;
    if (streakRef.current) streakRef.current.instanceMatrix.needsUpdate = true;
  }, [transforms, line.streakWidth, y]);
  return (
    <group>
      <instancedMesh ref={streakRef} args={[null, null, transforms.length]} name="IGNORE_GridStreaks">
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={line.color} transparent opacity={line.streakOpacity}
          blending={THREE.AdditiveBlending} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={coreRef} args={[null, null, transforms.length]} name="IGNORE_GridLines">
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={line.color} transparent opacity={line.coreOpacity} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

// Entrance ramp wedge into a tunnel mouth: realm floor down to
// the inside deck, gentle slope, road tile, glowing edge lines.
// DRIVE_ name: the bike ground ray rides it, the wall ray ignores
// it. Walk ground height comes from rampGroundY (same slope).
export function RampWedge({ color = '#00ffff' }) {
  const geo = useMemo(() => {
    const w = RAMP.laneHalfWidth;
    const z0 = RAMP.zStart, z1 = 2, y1 = RAMP.deckOffset;
    const pos = new Float32Array([
      -w, 0, z0, w, 0, z0, -w, y1, z1,
      w, 0, z0, w, y1, z1, -w, y1, z1,
    ]);
    const uv = new Float32Array([0, 0, 2, 0, 0, 6, 2, 0, 2, 6, 0, 6]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }, []);
  const mat = useTileMaterial('road', { repeatX: 1, repeatY: 1, side: THREE.DoubleSide });
  return (
    <group>
      <mesh name="DRIVE_Ramp" geometry={geo} material={mat} dispose={null} />
      {[-RAMP.laneHalfWidth, RAMP.laneHalfWidth].map((x) => (
        <mesh key={x} position={[x, RAMP.deckOffset / 2 + 0.15, (RAMP.zStart + 2) / 2]}
          rotation={[Math.atan2(-RAMP.deckOffset, 2 - RAMP.zStart), 0, 0]} dispose={null}>
          <boxGeometry args={[0.35, 0.18, 2 - RAMP.zStart]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  );
}
