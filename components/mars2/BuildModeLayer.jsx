// components/mars2/BuildModeLayer.jsx
// MARS 2 — BUILD MODE layer (Merlin, Nov 17, 2026).
//
// What it draws, and when:
//   · Land plots — ONLY in build mode. Blue squares on the dirt
//     for mines you can build (pulsing blue = the first mine in
//     that area is FREE, solid blue = it costs 20 iron ore);
//     barracks plots stay amber; depot plots glow gold. A selected
//     plot glows bright, a plot with a building on it stops
//     drawing (the building stands there instead).
//   · Mining areas — ONLY in build mode. A tinted disc per area
//     in its material's colour, so the designated ground reads
//     at a glance: mines go here, nowhere else.
//   · Buildings — ALWAYS, once built. A mine is a drill rig
//     (silo + mast, its material's colour); barracks are a long
//     hut with a lit door; a Depot is two gold storage tanks.
//     All grow with their tier — the upgrade you can see.
//   · Mine wraps (Merlin, Dec 5, 2026): a BUILT mine wears the
//     Rider's lava-crack graphic on its structure (silo + drill
//     pad — the same lava wrap as the magenta borders), and the
//     ground ring under it wears the procedural graphic of the
//     resource it yields (iron-ore rust, silicon crystal,
//     titanium-ore slate plates, water-ice — lib/mars2/
//     mine-wraps.js). Unbuilt plots keep their blue frames —
//     the wraps only ever dress a mine that is built.
//   · Building-part wraps (Merlin, Dec 6, 2026 addendum): every
//     structural part of the mine building wears its own mine's
//     resource wrap — the drill mast + drill bit join the ground
//     ring in the resource graphic; the silo + drill pad keep the
//     lava (built mines get the lava wrap — the two orders share
//     a surface only where they can). The status light + tier
//     pips stay bare lamps: they ARE the working/tier signal,
//     and a texture over them would hide it.
//   · Night lighting + border graphics (Merlin, Dec 6, 2026):
//     built structures carry a real point light (night + 70 m
//     gated — invisible lights drop out of the shader's count);
//     in BUILD MODE every plot and building border wears its OWN
//     Blade Runner graphic, one per type (lib/mars2/
//     night-lighting.js), the photo as map + emissiveMap so the
//     border IS a light source at night, scrolling with the
//     Hermes building-border spiral (0.02 u/s, beams along x,
//     posts along y, mirrored in every edge). The built mine's
//     border is always on — it is the mine's night presence.
//     Until a border photo lands the frames keep their flat
//     colours (blue mine / amber barracks / gold depot), so
//     nothing ever goes blank.
// Tap a plot in build mode to select it (a tap is a press and
// release with almost no movement — drags still look around).
// Pure R3F: no state of its own, everything arrives as props.

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mars2TerrainHeight } from '@/lib/mars2/terrain';
import { zoneDiscGeometry, zoneRingGeometry } from '@/lib/mars2/zone-geometry';
import { Html } from '@react-three/drei';
import { BUILDING_SCALE, PLOT_SIZE_M, mineOutputPerMin, mineFullness, isBoosted, richVeinFor } from '@/lib/mars2/build-mode';
import { materialById } from '@/lib/economy/materials';
import { materialForMineWrap } from '@/lib/mars2/mine-wraps';
import { outpostSite, outpostDoorAngle, OUTPOST_SCALE } from '@/lib/mars2/world';
import {
  borderGraphicFor,
  borderGraphicForMaterial,
  borderGraphicPath,
  borderGraphicTypes,
  borderRepeatFor,
  borderEmissiveIntensity,
  structureLightVisible,
  MALL_BORDER_SPIRAL_BEAM,
  MALL_BORDER_SPIRAL_POST,
  BORDER_EMISSIVE_DAY,
  STRUCTURE_LIGHT_INTENSITY,
  STRUCTURE_LIGHT_DISTANCE,
  STRUCTURE_LIGHT_DECAY,
  DEPOT_LIGHT_INTENSITY,
  DEPOT_LIGHT_DISTANCE,
} from '@/lib/mars2/night-lighting';
import { distanceGlowIntensity } from '@/lib/glow-distance';
import {
  LAVA_FLOORS_MAP,
  LAVA_FLOOR_FLOW,
  makeLavaRockMaterial,
  scrollLava,
  useLavaTexture,
} from '@/lib/textures/lava-rock';

// The outpost's border frame (build mode only): the domes run
// along local x from -7.2 (big dome's far edge) to +6.4 (small
// dome's far edge) and ±3.2 in z — scaled by OUTPOST_SCALE.
const OUTPOST_FRAME_W = 13.6 * OUTPOST_SCALE;
const OUTPOST_FRAME_D = 6.4 * OUTPOST_SCALE;

// The seven border photos, loaded once and cached (the
// useLavaTexture pattern): one per building/plot type. Null until
// a photo lands; the frames keep their flat colours until then.
const borderTextureCache = new Map();
function useBorderTextures() {
  const [texs, setTexs] = useState(() => {
    const m = {};
    for (const t of borderGraphicTypes()) {
      const path = borderGraphicPath(t);
      if (path && borderTextureCache.has(path)) m[t] = borderTextureCache.get(path);
    }
    return m;
  });
  useEffect(() => {
    let live = true;
    for (const t of borderGraphicTypes()) {
      const path = borderGraphicPath(t);
      if (!path || borderTextureCache.has(path)) continue;
      new THREE.TextureLoader().load(path, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.wrapS = THREE.MirroredRepeatWrapping;
        loaded.wrapT = THREE.MirroredRepeatWrapping;
        borderTextureCache.set(path, loaded);
        if (live) setTexs((prev) => ({ ...prev, [t]: loaded }));
      });
    }
    return () => { live = false; };
  }, []);
  return texs;
}

// One border material: the photo as map AND emissiveMap, so the
// graphic reads in daylight and IS a light source at night. The
// texture is CLONED per bar orientation (the clone shares the
// photo, so each graphic still loads exactly once) — the repeat
// swaps with the orientation, one tile per metre of bar, and the
// clone carries its spiral direction for the scroll.
function makeBorderMaterial(tex, orientation, lengthM) {
  const clone = tex.clone();
  clone.needsUpdate = true;
  const r = borderRepeatFor(lengthM, orientation);
  clone.repeat.set(r.x, r.y);
  clone.userData.spiral = orientation;
  const m = new THREE.MeshStandardMaterial({
    map: clone,
    emissiveMap: clone,
    emissive: '#ffffff',
    emissiveIntensity: BORDER_EMISSIVE_DAY,
    transparent: true,
    opacity: 0.9,
    roughness: 0.6,
    metalness: 0.1,
  });
  m.userData.frameBar = true;
  return m;
}

function plotFrameGeometry(size, { color = '#ffb37a', opacity = 0.55, bar = 0.25, sizeD = size, borderMats = null } = {}) {
  // A frame lying on the dirt: four thin bars. Mines draw blue
  // (Merlin, Dec 4, 2026 — the pale amber frames blended into
  // the dirt and a new user could not tell which plots can be
  // built); barracks keep the amber default; depots draw gold
  // (Merlin, Dec 6, 2026) so the storage plots read apart. With
  // borderMats the bars wear the type's Blade Runner graphic
  // instead (Merlin, Dec 6, 2026) — beams along the width, posts
  // along the depth — flat colours until the photo lands.
  const g = new THREE.Group();
  const barMesh = (w, d, x, z, mat) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.12, d),
      mat || new THREE.MeshBasicMaterial({ color, transparent: true, opacity }),
    );
    m.material.userData.frameBar = true;
    m.position.set(x, 0.06, z);
    return m;
  };
  const h = size / 2;
  const hd = sizeD / 2;
  const t = bar;
  g.add(barMesh(size, t, 0, -hd, borderMats ? borderMats.beam : null));
  g.add(barMesh(size, t, 0, hd, borderMats ? borderMats.beam : null));
  g.add(barMesh(t, sizeD, -h, 0, borderMats ? borderMats.post : null));
  g.add(barMesh(t, sizeD, h, 0, borderMats ? borderMats.post : null));
  return g;
}

function MinePlotPulse({ group, pulse, baseOpacity }) {
  // A FREE mine plot pulses blue (0.65–0.95) so the first claim
  // in each area draws the eye; an EXTRA plot (its area already
  // has a mine) sits solid at the base opacity. Barracks plots
  // never pulse — they keep the amber default.
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    group.traverse((o) => {
      if (o.material && o.material.userData && o.material.userData.frameBar) {
        o.material.opacity = pulse
          ? 0.65 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3))
          : baseOpacity;
      }
    });
  });
  return null;
}

// One shared temp for the border distance math — no allocation
// per frame, no allocation per bar.
const _borderTmp = new THREE.Vector3();

function BorderGlow({ group, nightFRef }) {
  // The border's night life (Merlin, Dec 6, 2026): the photo's
  // emissive lifts to full glow at night (0.25 by day), and the
  // graphic scrolls with the Hermes building-border spiral —
  // 0.02 offset units/s, beams along x, posts along y, mirrored
  // in every edge. Flat-colour frames have no emissive and no
  // map, so the guards skip them untouched.
  // GLOW RULE (Merlin, Dec 8): the day/night value is the on/off
  // gate; the distance ramp sets the brightness (0.6 up close,
  // 1.0 far away). At close range the day/night difference
  // flattens — that is the open question in STATE.md.
  useFrame((state, delta) => {
    const nightF = nightFRef ? nightFRef.current : 0;
    const cam = state.camera.position;
    const seen = new Set();
    group.traverse((o) => {
      const m = o.material;
      if (!m || !m.userData || !m.userData.frameBar || seen.has(m)) return;
      seen.add(m);
      if (m.emissiveIntensity !== undefined) {
        o.getWorldPosition(_borderTmp);
        m.emissiveIntensity = distanceGlowIntensity(_borderTmp.distanceTo(cam), borderEmissiveIntensity(nightF));
      }
      const tex = m.map;
      if (tex && tex.userData && tex.userData.spiral) {
        const s = tex.userData.spiral === 'post' ? MALL_BORDER_SPIRAL_POST : MALL_BORDER_SPIRAL_BEAM;
        tex.offset.x += s.x * delta;
        tex.offset.y += s.y * delta;
      }
    });
  });
  return null;
}

function StructureLights({ buildings, plotById, nightFRef }) {
  // One warm point light per built structure (Merlin, Dec 6,
  // 2026) — the mines, barracks and depot ARE light sources at
  // night. Gated to night AND 70 m from the camera: a light with
  // visible=false drops out of three.js's light count, so the
  // shader never carries the whole settlement at once, only the
  // neighbourhood. Intensity fades with nightF, no hard pop.
  const { camera } = useThree();
  const lightsRef = useRef([]);
  useFrame(() => {
    const nightF = nightFRef ? nightFRef.current : 0;
    const entries = buildings || [];
    for (let i = 0; i < entries.length; i++) {
      const light = lightsRef.current[i];
      if (!light) continue;
      const plot = plotById.get(entries[i].plotId);
      if (!plot) {
        light.visible = false;
        continue;
      }
      const dist = Math.hypot(camera.position.x - plot.x, camera.position.z - plot.z);
      light.visible = structureLightVisible(nightF, dist);
      if (light.visible) {
        light.intensity = (entries[i].kind === 'depot' ? DEPOT_LIGHT_INTENSITY : STRUCTURE_LIGHT_INTENSITY) * nightF;
      }
    }
  });
  return (
    <group>
      {(buildings || []).map((b, i) => {
        const plot = plotById.get(b.plotId);
        if (!plot) return null;
        const distance = b.kind === 'depot' ? DEPOT_LIGHT_DISTANCE : STRUCTURE_LIGHT_DISTANCE;
        const y = (plot.y || 0) + (b.kind === 'mine' ? 2 : 1.5);
        return (
          <pointLight
            key={b.id}
            ref={(el) => { lightsRef.current[i] = el; }}
            position={[plot.x, y, plot.z]}
            color="#ffb37a"
            intensity={0}
            distance={distance}
            decay={STRUCTURE_LIGHT_DECAY}
            visible={false}
          />
        );
      })}
    </group>
  );
}

function MineMesh({ building, plot, lavaMat, wrapMat, buildMode = false, depotBonus = 0 }) {
  const scale = BUILDING_SCALE.mine[building.tier - 1];
  const mat = materialById(plot.materialId) || { color: '#c98a5a' };
  const y = plot.y;
  // Rate + fullness, right on the mine (Merlin, Dec 6, 2026).
  const rate = mineOutputPerMin(building);
  const fullness = mineFullness(building, depotBonus);
  const boosted = isBoosted(building);
  const vein = building.vein || null;
  return (
    <group position={[plot.x, y, plot.z]} scale={scale}>
      {/* drill pad — lava-wrapped once built; flat brown until the lava photo lands */}
      <mesh position={[0, 0.15, 0]} material={lavaMat || undefined}>
        <boxGeometry args={[3.4, 0.3, 3.4]} />
        {!lavaMat && (
          <meshStandardMaterial color="#5a3220" roughness={0.9} />
        )}
      </mesh>
      {/* silo — lava-wrapped once built; its material's colour until the lava photo lands */}
      <mesh position={[-0.8, 1.1, -0.6]} material={lavaMat || undefined}>
        <cylinderGeometry args={[0.55, 0.65, 2.2, 12]} />
        {!lavaMat && (
          <meshStandardMaterial color={mat.color} roughness={0.6} metalness={0.35} />
        )}
      </mesh>
      {/* drill mast, leaning over the seam — resource-wrapped
          in its own mine's resource; pale steel until the wrap
          material exists (procedural, so wrapMat is never null
          in practice — the fallback is a guard, not a state) */}
      <mesh position={[0.9, 1.4, 0.7]} rotation={[0.35, 0, -0.25]} material={wrapMat || undefined}>
        <cylinderGeometry args={[0.09, 0.12, 2.8, 8]} />
        {!wrapMat && (
          <meshStandardMaterial color="#cfd6dd" roughness={0.4} metalness={0.6} />
        )}
      </mesh>
      {/* drill bit at the ground — resource-wrapped, same as
          the mast; slate grey until the wrap material exists */}
      <mesh position={[1.25, 0.35, 1.0]} material={wrapMat || undefined}>
        <coneGeometry args={[0.28, 0.7, 10]} />
        {!wrapMat && (
          <meshStandardMaterial color="#8a94a8" roughness={0.4} metalness={0.7} />
        )}
      </mesh>
      {/* status light — amber while it works. NOT wrapped: it
          is a lamp, and a texture over it would hide the signal. */}
      <mesh position={[0, 2.45, -0.6]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshBasicMaterial color="#ffb37a" />
      </mesh>
      {/* tier pips: one light per tier, so the upgrade reads.
          NOT wrapped, same reason as the status light. */}
      {Array.from({ length: building.tier }).map((_, i) => (
        <mesh key={i} position={[-1.4 + i * 0.4, 0.45, 1.55]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial color="#9dffb0" />
        </mesh>
      ))}
      {/* Rate + fullness label — build mode only: constant screen
          size (no distanceFactor blow-up), no pointer, under the
          build panel (z 6) so it never covers the panel. */}
      {buildMode && (
        <Html position={[0, 3.4, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div style={{ fontSize: 10, letterSpacing: 1, color: '#f0dcc8', background: 'rgba(16,7,3,0.85)', border: '1px solid #e07840', borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap' }}>
            {rate}/min · {fullness.stored}/{fullness.cap}{boosted ? ' ⚡×2' : ''}{vein ? ' ✦' : ''}
          </div>
        </Html>
      )}
    </group>
  );
}

function BarracksMesh({ building, plot }) {
  const scale = BUILDING_SCALE.barracks[building.tier - 1];
  const y = plot.y;
  return (
    <group position={[plot.x, y, plot.z]} scale={scale}>
      {/* long hut */}
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[4.6, 1.8, 2.6]} />
        <meshStandardMaterial color="#b0703c" roughness={0.85} />
      </mesh>
      {/* roof */}
      <mesh position={[0, 1.95, 0]}>
        <boxGeometry args={[4.9, 0.25, 2.9]} />
        <meshStandardMaterial color="#7a4a28" roughness={0.9} />
      </mesh>
      {/* lit door — crew are home */}
      <mesh position={[0, 0.85, 1.32]}>
        <planeGeometry args={[0.9, 1.5]} />
        <meshBasicMaterial color="#ffca7a" />
      </mesh>
      {/* bunks read as windows along the flank */}
      {[-1.5, 0, 1.5].map((x) => (
        <mesh key={x} position={[x, 1.1, 1.31]}>
          <planeGeometry args={[0.55, 0.4]} />
          <meshBasicMaterial color="#ffd9a0" />
        </mesh>
      ))}
      {/* tier pips */}
      {Array.from({ length: building.tier }).map((_, i) => (
        <mesh key={i} position={[-1.4 + i * 0.4, 2.25, 1.0]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial color="#9dffb0" />
        </mesh>
      ))}
    </group>
  );
}

function DepotMesh({ building, plot }) {
  // A Depot (Merlin, Dec 6, 2026): two gold storage tanks lying
  // side by side on a pad — storage, nothing else. It grows with
  // its tier like the other buildings, so the upgrade reads.
  const scale = BUILDING_SCALE.depot[building.tier - 1];
  const y = plot.y;
  return (
    <group position={[plot.x, y, plot.z]} scale={scale}>
      {/* storage pad */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[4.4, 0.3, 3.4]} />
        <meshStandardMaterial color="#5a3220" roughness={0.9} />
      </mesh>
      {/* two horizontal tanks, gold — the stored material */}
      <mesh position={[-0.85, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 2.6, 14]} />
        <meshStandardMaterial color="#ffd24d" roughness={0.45} metalness={0.5} />
      </mesh>
      <mesh position={[0.85, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 2.6, 14]} />
        <meshStandardMaterial color="#e8a83c" roughness={0.45} metalness={0.5} />
      </mesh>
      {/* vent pipe on the first tank */}
      <mesh position={[-0.85, 1.9, 0.8]}>
        <cylinderGeometry args={[0.09, 0.09, 0.8, 8]} />
        <meshStandardMaterial color="#8a94a8" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* status light — gold while it stores */}
      <mesh position={[0, 1.95, 0]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshBasicMaterial color="#ffd24d" />
      </mesh>
      {/* tier pips: one light per tier, so the upgrade reads */}
      {Array.from({ length: building.tier }).map((_, i) => (
        <mesh key={i} position={[-1.4 + i * 0.4, 0.45, 1.55]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshBasicMaterial color="#9dffb0" />
        </mesh>
      ))}
    </group>
  );
}

export default function BuildModeLayer({
  profile, buildMode, plots, areas, buildings, selectedPlotId, onSelectPlot,
  depotBonus = 0, nightFRef, outpostSiteOverride,
}) {
  const { camera, gl } = useThree();
  const plotMeshes = useRef(new Map());
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const pointer = useMemo(() => new THREE.Vector2(), []);
  // The seven border photos (Merlin, Dec 6, 2026): one Blade
  // Runner graphic per building/plot type. Null until a photo
  // lands; the frames keep flat colours until then.
  const borderTexs = useBorderTextures();

  // The Rider's lava-crack photo, shared by every built mine's
  // structure (silo + drill pad) — the same lava wrap as the
  // magenta borders. Null until the photo lands; the mines keep
  // their flat colours until then, so nothing ever goes blank.
  // The texture is CLONED before dressing: the cached instance is
  // shared with the Ghost Rider world, and the mine repeat (2,2)
  // must not rewrite its repeat. The clone shares the photo, so
  // the lava still loads exactly once.
  const lavaTex = useLavaTexture(LAVA_FLOORS_MAP);
  const lavaMat = useMemo(() => {
    if (!lavaTex) return null;
    const tex = lavaTex.clone();
    tex.needsUpdate = true;
    return makeLavaRockMaterial(THREE, tex, { repeat: { x: 2, y: 2 } });
  }, [lavaTex]);

  // The lava flows under the rock (house wrap rule: the light on
  // a wrap animates). No-ops while the photo hasn't landed.
  useFrame(({ clock }, delta) => {
    scrollLava(lavaMat, delta, clock.getElapsedTime(), LAVA_FLOOR_FLOW);
  });

  const occupied = useMemo(() => {
    const set = new Set();
    for (const b of buildings || []) set.add(b.plotId);
    return set;
  }, [buildings]);

  // Which mining areas already hold a mine: the first claim in
  // an area is FREE, so its plots pulse blue; an area with a mine
  // already staked shows solid blue (its next mine costs 20 iron).
  const areasWithMine = useMemo(() => {
    const byPlot = new Map((plots || []).map((p) => [p.id, p]));
    const set = new Set();
    for (const b of buildings || []) {
      if (b.kind !== 'mine') continue;
      const plot = byPlot.get(b.plotId);
      if (plot && plot.areaId) set.add(plot.areaId);
    }
    return set;
  }, [buildings, plots]);

  // Zone tint + boundary line, DRAPED over the terrain: the
  // geometry vertices already carry world coordinates and the
  // levelled height, so the meshes sit at the origin, unrotated.
  const zoneGeoms = useMemo(() => {
    const heightAt = (x, z) => mars2TerrainHeight(x, z, profile);
    // The boundary line is terrain-tinted: the material colour
    // lerped 50% toward Mars dirt, so the ring reads as part of
    // the land instead of a painted line on it.
    const dirt = new THREE.Color('#b0703c');
    return (areas || []).map((a) => {
      const mat = materialById(a.materialId) || { color: '#c98a5a' };
      const ringColor = `#${new THREE.Color(mat.color).lerp(dirt, 0.5).getHexString()}`;
      return {
        area: a,
        disc: zoneDiscGeometry(a, heightAt),
        ring: zoneRingGeometry(a, heightAt),
        ringColor,
      };
    });
  }, [areas, profile]);

  useEffect(() => () => {
    for (const g of zoneGeoms) {
      g.disc.dispose();
      g.ring.dispose();
    }
  }, [zoneGeoms]);

  const plotById = useMemo(() => {
    const map = new Map();
    for (const p of plots || []) map.set(p.id, p);
    return map;
  }, [plots]);

  // Tap to select a plot in build mode: press + release with
  // almost no movement (a drag still looks around — the walker
  // rig owns it). Raycast against the plot frames only.
  useEffect(() => {
    if (!buildMode) return undefined;
    const el = gl.domElement;
    let down = null;
    const onDown = (e) => {
      const t = e.touches ? e.touches[0] : e;
      down = { x: t.clientX, y: t.clientY, t: Date.now() };
    };
    const onUp = (e) => {
      if (!down) return;
      const t = e.changedTouches ? e.changedTouches[0] : e;
      const moved = Math.hypot(t.clientX - down.x, t.clientY - down.y);
      const held = Date.now() - down.t;
      down = null;
      if (moved > 8 || held > 500) return;
      const rect = el.getBoundingClientRect();
      pointer.set(
        ((t.clientX - rect.left) / rect.width) * 2 - 1,
        -((t.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const meshes = [...plotMeshes.current.values()].filter(Boolean);
      const hits = raycaster.intersectObjects(meshes, true);
      for (const h of hits) {
        let o = h.object;
        while (o) {
          if (o.userData && o.userData.plotId) {
            if (onSelectPlot) onSelectPlot(o.userData.plotId);
            return;
          }
          o = o.parent;
        }
      }
    };
    el.addEventListener('mousedown', onDown);
    el.addEventListener('mouseup', onUp);
    el.addEventListener('touchstart', onDown, { passive: true });
    el.addEventListener('touchend', onUp, { passive: true });
    return () => {
      el.removeEventListener('mousedown', onDown);
      el.removeEventListener('mouseup', onUp);
      el.removeEventListener('touchstart', onDown);
      el.removeEventListener('touchend', onUp);
    };
  }, [buildMode, gl, camera, raycaster, pointer, onSelectPlot]);

  const frames = useMemo(() => {
    // One frame group per plot, built once per plots list. With a
    // border photo loaded the frame wears its type's Blade Runner
    // graphic (Merlin, Dec 6, 2026) — mine plots by their
    // resource, barracks warm, depot cranes-and-cargo — so the
    // plot types read apart by their border; until the photo
    // lands the flat colours stand (mine sky blue #2f9dff,
    // solid 0.9, wider bars so they read against the red dirt;
    // depot gold #ffd24d the same way; barracks amber default).
    const frameFor = (p) => {
      let type = null;
      if (p.kind === 'mine') {
        const area = (areas || []).find((a) => a.id === p.areaId);
        type = borderGraphicForMaterial(area ? area.materialId : null).type;
      } else if (p.kind === 'barracks') type = 'barracks';
      else if (p.kind === 'depot') type = 'depot';
      const tex = type ? borderTexs[type] : null;
      if (!tex) {
        return p.kind === 'mine'
          ? plotFrameGeometry(p.size, { color: '#2f9dff', opacity: 0.9, bar: 0.35 })
          : p.kind === 'depot'
            ? plotFrameGeometry(p.size, { color: '#ffd24d', opacity: 0.9, bar: 0.35 })
            : plotFrameGeometry(p.size);
      }
      const borderMats = {
        beam: makeBorderMaterial(tex, 'beam', p.size),
        post: makeBorderMaterial(tex, 'post', p.size),
      };
      return plotFrameGeometry(p.size, { borderMats, bar: 0.35 });
    };
    return (plots || []).map((p) => ({
      plot: p,
      group: frameFor(p),
    }));
  }, [plots, areas, borderTexs]);

  useEffect(() => () => {
    for (const { group } of frames) {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
  }, [frames]);

  // Built buildings wear their border too (Merlin, Dec 6, 2026):
  // one graphic per building type. The mine's border is ALWAYS
  // on — it is the mine's night presence; barracks + depot
  // frames render in build mode only (the render gates them).
  const buildingFrames = useMemo(() => {
    const map = new Map();
    const byPlot = new Map((plots || []).map((p) => [p.id, p]));
    for (const b of buildings || []) {
      const plot = byPlot.get(b.plotId);
      if (!plot) continue;
      let type = null;
      if (b.kind === 'mine') {
        const area = (areas || []).find((a) => a.id === plot.areaId);
        type = borderGraphicForMaterial(area ? area.materialId : null).type;
      } else if (b.kind === 'barracks') type = 'barracks';
      else if (b.kind === 'depot') type = 'depot';
      const tex = type ? borderTexs[type] : null;
      if (!tex) continue;
      const borderMats = {
        beam: makeBorderMaterial(tex, 'beam', plot.size),
        post: makeBorderMaterial(tex, 'post', plot.size),
      };
      map.set(b.id, plotFrameGeometry(plot.size, { borderMats, bar: 0.35 }));
    }
    return map;
  }, [buildings, plots, areas, borderTexs]);

  useEffect(() => () => {
    for (const group of buildingFrames.values()) {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
    }
  }, [buildingFrames]);

  // The outpost's border (build mode only, Merlin, Dec 6, 2026):
  // the hero graphic — gold dragon — on a frame around the domes,
  // rotated with the outpost's door angle.
  const outpostFrame = useMemo(() => {
    const tex = borderTexs.outpost;
    if (!tex) return null;
    const site = outpostSiteOverride || outpostSite(profile);
    const borderMats = {
      beam: makeBorderMaterial(tex, 'beam', OUTPOST_FRAME_W),
      post: makeBorderMaterial(tex, 'post', OUTPOST_FRAME_D),
    };
    return {
      site,
      angle: outpostDoorAngle(site),
      group: plotFrameGeometry(OUTPOST_FRAME_W, { sizeD: OUTPOST_FRAME_D, borderMats, bar: 0.35 }),
    };
  }, [profile, outpostSiteOverride, borderTexs]);

  useEffect(() => () => {
    if (!outpostFrame) return;
    outpostFrame.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }, [outpostFrame]);

  return (
    <group>
      {/* Mining areas — build mode only: one tinted disc each, in
          its material's colour, draped flush with the dirt, plus
          the boundary line hugging the rim. */}
      {buildMode && zoneGeoms.map(({ area: a, disc, ring, ringColor }) => {
        const mat = materialById(a.materialId) || { color: '#c98a5a' };
        return (
          <group key={a.id}>
            <mesh geometry={disc}>
              <meshBasicMaterial color={mat.color} transparent opacity={0.16} depthWrite={false} vertexColors />
            </mesh>
            <mesh geometry={ring}>
              <meshBasicMaterial color={ringColor} transparent opacity={0.35} depthWrite={false} vertexColors />
            </mesh>
          </group>
        );
      })}
      {/* Plots — build mode only: empty mine plots glow blue
          (pulsing = the first mine in that area is FREE, solid =
          it costs 20 iron ore), barracks plots glow amber, depot
          plots glow gold; the selected one glows bright; occupied
          plots are the building itself, so no frame. */}
      {buildMode && frames.map(({ plot, group }) => {
        const selected = plot.id === selectedPlotId;
        if (occupied.has(plot.id)) {
          // A built plot has no frame — the building stands there —
          // but it still needs a tap target, or tapping a built
          // mine selects nothing and the panel never shows it. An
          // invisible plane on the ground, registered in the same
          // raycast map as the frames; the selected highlight reads
          // the same as an empty plot's.
          return (
            <mesh
              key={plot.id}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[plot.x, mars2TerrainHeight(plot.x, plot.z, profile) + 0.05, plot.z]}
              ref={(el) => {
                if (el) {
                  el.userData.plotId = plot.id;
                  plotMeshes.current.set(plot.id, el);
                } else {
                  plotMeshes.current.delete(plot.id);
                }
              }}
            >
              <planeGeometry args={[PLOT_SIZE_M, PLOT_SIZE_M]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              {selected && (
                <mesh position={[0, 0, 0.02]}>
                  <planeGeometry args={[PLOT_SIZE_M, PLOT_SIZE_M]} />
                  <meshBasicMaterial color="#ffd9a0" transparent opacity={0.22} depthWrite={false} />
                </mesh>
              )}
            </mesh>
          );
        }
        return (
          <primitive
            key={plot.id}
            object={group}
            position={[plot.x, mars2TerrainHeight(plot.x, plot.z, profile) + 0.05, plot.z]}
            ref={(el) => {
              if (el) {
                el.userData.plotId = plot.id;
                el.traverse((o) => { o.userData.plotId = plot.id; });
                plotMeshes.current.set(plot.id, el);
              } else {
                plotMeshes.current.delete(plot.id);
              }
            }}
          >
            {/* brighten the selected frame */}
            {selected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
                <planeGeometry args={[PLOT_SIZE_M, PLOT_SIZE_M]} />
                <meshBasicMaterial color="#ffd9a0" transparent opacity={0.22} depthWrite={false} />
              </mesh>
            )}
            {/* the border's night life: emissive glow + Hermes spiral */}
            <BorderGlow group={group} nightFRef={nightFRef} />
            {/* unbuilt mine plots: blue, pulsing while the
                first claim in the area is FREE, solid once the
                area already has a mine */}
            {plot.kind === 'mine' && (
              <MinePlotPulse
                group={group}
                pulse={!areasWithMine.has(plot.areaId)}
                baseOpacity={0.9}
              />
            )}
            {/* rich vein marker (Merlin, Dec 6, 2026): a gold
                diamond above a rich plot, so the vein reads
                before claiming — the panel names it too. */}
            {plot.kind === 'mine' && richVeinFor(plot.id) && (
              <mesh position={[0, 1.6, 0]}>
                <octahedronGeometry args={[0.45]} />
                <meshBasicMaterial color="#ffd94d" />
              </mesh>
            )}
          </primitive>
        );
      })}
      {/* Buildings — always, once built. */}
      {(buildings || []).map((b) => {
        const plot = plotById.get(b.plotId);
        if (!plot) return null;
        if (b.kind === 'mine') {
          const area = (areas || []).find((a) => a.id === plot.areaId);
          const materialId = area ? area.materialId : null;
          // This mine's own resource wrap, shared by the ground
          // ring AND the building parts (mast + bit): one material
          // per resource, resolved from the mine's own area — an
          // iron-ore mine wears iron-ore everywhere, a silicon
          // mine silicon, and so on. (A missing area falls back
          // to iron-ore inside materialForMineWrap, as the ring
          // already did.)
          const wrapMat = materialForMineWrap(materialId);
          return (
            <group key={b.id}>
              {/* Resource ground ring: the plot under a built mine
                  wears its resource's graphic, so the mine reads
                  at a glance — rust ore, pale crystal, slate
                  plates, or ice. The lava takes the mine's core
                  structure (MineMesh silo + pad); the ring AND the
                  mast + bit take the resource. Unbuilt plots never
                  draw this — their blue frame stays the whole story. */}
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[plot.x, plot.y + 0.06, plot.z]}
                material={wrapMat}
              >
                <planeGeometry args={[PLOT_SIZE_M, PLOT_SIZE_M]} />
              </mesh>
              <MineMesh building={b} plot={{ ...plot, materialId }} lavaMat={lavaMat} wrapMat={wrapMat} buildMode={buildMode} depotBonus={depotBonus} />
              {/* the built mine's border (Merlin, Dec 6, 2026):
                  always on — its own resource's Blade Runner
                  graphic, glowing at night. In build mode this
                  IS the mine's per-type border: one frame, one
                  graphic, no double-frame. */}
              {buildingFrames.get(b.id) && (
                <primitive
                  object={buildingFrames.get(b.id)}
                  position={[plot.x, plot.y + 0.05, plot.z]}
                >
                  <BorderGlow group={buildingFrames.get(b.id)} nightFRef={nightFRef} />
                </primitive>
              )}
            </group>
          );
        }
        if (b.kind === 'depot') {
          return (
            <group key={b.id}>
              <DepotMesh building={b} plot={plot} />
              {/* depot border — build mode only */}
              {buildMode && buildingFrames.get(b.id) && (
                <primitive
                  object={buildingFrames.get(b.id)}
                  position={[plot.x, plot.y + 0.05, plot.z]}
                >
                  <BorderGlow group={buildingFrames.get(b.id)} nightFRef={nightFRef} />
                </primitive>
              )}
            </group>
          );
        }
        return (
          <group key={b.id}>
            <BarracksMesh building={b} plot={plot} />
            {/* barracks border — build mode only */}
            {buildMode && buildingFrames.get(b.id) && (
              <primitive
                object={buildingFrames.get(b.id)}
                position={[plot.x, plot.y + 0.05, plot.z]}
              >
                <BorderGlow group={buildingFrames.get(b.id)} nightFRef={nightFRef} />
              </primitive>
            )}
          </group>
        );
      })}
      {/* The outpost's border — build mode only: the gold dragon
          around the domes, glowing at night. */}
      {buildMode && outpostFrame && (
        <primitive
          object={outpostFrame.group}
          position={[outpostFrame.site.x, mars2TerrainHeight(outpostFrame.site.x, outpostFrame.site.z, profile) + 0.05, outpostFrame.site.z]}
          rotation={[0, outpostFrame.angle, 0]}
        >
          <BorderGlow group={outpostFrame.group} nightFRef={nightFRef} />
        </primitive>
      )}
      {/* Structure lights — every built structure a light source
          at night (Merlin, Dec 6, 2026). */}
      <StructureLights buildings={buildings} plotById={plotById} nightFRef={nightFRef} />
    </group>
  );
}
