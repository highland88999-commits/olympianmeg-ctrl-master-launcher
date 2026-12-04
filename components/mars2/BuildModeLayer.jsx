// components/mars2/BuildModeLayer.jsx
// MARS 2 — BUILD MODE layer (Merlin, Nov 17, 2026).
//
// What it draws, and when:
//   · Land plots — ONLY in build mode. Blue squares on the dirt
//     for mines you can build (pulsing blue = the first mine in
//     that area is FREE, solid blue = it costs 20 iron ore);
//     barracks plots stay amber. A selected plot glows bright,
//     a plot with a building on it stops drawing (the building
//     stands there instead).
//   · Mining areas — ONLY in build mode. A tinted disc per area
//     in its material's colour, so the designated ground reads
//     at a glance: mines go here, nowhere else.
//   · Buildings — ALWAYS, once built. A mine is a drill rig
//     (silo + mast, its material's colour); barracks are a long
//     hut with a lit door. Both grow with their tier — the
//     upgrade you can see.
// Tap a plot in build mode to select it (a tap is a press and
// release with almost no movement — drags still look around).
// Pure R3F: no state of its own, everything arrives as props.

'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mars2TerrainHeight } from '@/lib/mars2/terrain';
import { zoneDiscGeometry, zoneRingGeometry } from '@/lib/mars2/zone-geometry';
import { BUILDING_SCALE, PLOT_SIZE_M } from '@/lib/mars2/build-mode';
import { materialById } from '@/lib/economy/materials';

function plotFrameGeometry(size, { color = '#ffb37a', opacity = 0.55, bar = 0.25 } = {}) {
  // A square frame lying on the dirt: four thin bars. Mines draw
  // blue (Merlin, Dec 4, 2026 — the pale amber frames blended
  // into the dirt and a new user could not tell which plots can
  // be built); barracks keep the amber default.
  const g = new THREE.Group();
  const barMesh = (w, d, x, z) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.12, d),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity }),
    );
    m.material.userData.frameBar = true;
    m.position.set(x, 0.06, z);
    return m;
  };
  const h = size / 2;
  const t = bar;
  g.add(barMesh(size, t, 0, -h));
  g.add(barMesh(size, t, 0, h));
  g.add(barMesh(t, size, -h, 0));
  g.add(barMesh(t, size, h, 0));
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

function MineMesh({ building, plot }) {
  const scale = BUILDING_SCALE.mine[building.tier - 1];
  const mat = materialById(plot.materialId) || { color: '#c98a5a' };
  const y = plot.y;
  return (
    <group position={[plot.x, y, plot.z]} scale={scale}>
      {/* drill pad */}
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[3.4, 0.3, 3.4]} />
        <meshStandardMaterial color="#5a3220" roughness={0.9} />
      </mesh>
      {/* silo — wears the material's colour */}
      <mesh position={[-0.8, 1.1, -0.6]}>
        <cylinderGeometry args={[0.55, 0.65, 2.2, 12]} />
        <meshStandardMaterial color={mat.color} roughness={0.6} metalness={0.35} />
      </mesh>
      {/* drill mast, leaning over the seam */}
      <mesh position={[0.9, 1.4, 0.7]} rotation={[0.35, 0, -0.25]}>
        <cylinderGeometry args={[0.09, 0.12, 2.8, 8]} />
        <meshStandardMaterial color="#cfd6dd" roughness={0.4} metalness={0.6} />
      </mesh>
      {/* drill bit at the ground */}
      <mesh position={[1.25, 0.35, 1.0]}>
        <coneGeometry args={[0.28, 0.7, 10]} />
        <meshStandardMaterial color="#8a94a8" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* status light — amber while it works */}
      <mesh position={[0, 2.45, -0.6]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshBasicMaterial color="#ffb37a" />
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

export default function BuildModeLayer({
  profile, buildMode, plots, areas, buildings, selectedPlotId, onSelectPlot,
}) {
  const { camera, gl } = useThree();
  const plotMeshes = useRef(new Map());
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const pointer = useMemo(() => new THREE.Vector2(), []);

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
    // One frame group per plot, built once per plots list.
    // Mine plots draw strong sky blue (#2f9dff), solid 0.9, with
    // wider bars so they read against the red dirt; barracks
    // plots keep the amber default.
    return (plots || []).map((p) => ({
      plot: p,
      group: p.kind === 'mine'
        ? plotFrameGeometry(p.size, { color: '#2f9dff', opacity: 0.9, bar: 0.35 })
        : plotFrameGeometry(p.size),
    }));
  }, [plots]);

  useEffect(() => () => {
    for (const { group } of frames) {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
  }, [frames]);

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
          it costs 20 iron ore), barracks plots glow amber; the
          selected one glows bright; occupied plots are the
          building itself, so no frame. */}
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
          </primitive>
        );
      })}
      {/* Buildings — always, once built. */}
      {(buildings || []).map((b) => {
        const plot = plotById.get(b.plotId);
        if (!plot) return null;
        if (b.kind === 'mine') {
          const area = (areas || []).find((a) => a.id === plot.areaId);
          return <MineMesh key={b.id} building={b} plot={{ ...plot, materialId: area ? area.materialId : null }} />;
        }
        return <BarracksMesh key={b.id} building={b} plot={plot} />;
      })}
    </group>
  );
}
