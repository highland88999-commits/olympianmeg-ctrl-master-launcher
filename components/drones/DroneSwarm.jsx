// components/drones/DroneSwarm.jsx — the streaming-drone swarm in 3D
// (Merlin, Dec 6, 2026).
//
// 4 CGI drone cameras hovering ABOVE the CHARACTER in world space,
// one per angle (Close Up / Wide / High / Monument) — Merlin, Dec 23
// 2026: "They should follow the users character, not the user."
// Hosts anchor the swarm to their character (anchorRef / getPose,
// pose at the feet; yOffset for eye-height poses) and mount it
// inside the scene, so the drones live in the world around the
// character: they turn with the character, lag behind movement,
// and are occluded by the world like anything else in it. No
// character anchor = hub legacy: the hub walker body is read from
// the camera ground position (the hub has no separate avatar).
//
// Look (lib/drones/drone-look.js): dark gunmetal sphere, gold omega
// double-arch inlays, centre lens = glossy black one-way mirror with
// a smaller gold omega inside. NO antennas, NO propellers. The gold
// streaks scroll UP RAPIDLY (the living wrap).
//
// Hub graphics (Merlin, Dec 8, 2026): the body wears drone-body.jpg
// (the dark gunmetal + gold streaks, map AND emissiveMap, 0.9 — the
// established body glow), the inlays wear drone-omega-inlay.jpg (map
// AND emissiveMap, 1.6 — the established inlay glow), and the lens
// wears drone-lens.jpg (the gold omega inside the mirror, map AND
// emissiveMap at 0.6 — the planets-light constant, so the lens reads
// from a distance). The lens keeps its one-way-mirror rule: glossy
// black mirror, metalness 1.0, roughness 0.08 — the graphic replaces
// the canvas-drawn Ω, the mirror stays real. The gold ring on the
// drone holding the live feed angle is a state indicator, not a
// surface — it keeps plain gold (its own material, split off the
// inlay material).
//
// Tap / click a drone (onPointerDown on the mesh, the hub idiom) opens
// the service panel. The drone holding the live feed angle wears a
// gold ring, so the cut is visible in the swarm.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { registerGlowMaterial } from '../../lib/glow-distance';
import * as THREE from 'three';
import {
  spawnDroneSwarm,
  updateDroneSwarm,
  DRONE_FORMATION,
} from '../../lib/drones/drone-agent';
import {
  DRONE_BODY_RADIUS_M,
  DRONE_BODY_COLOR,
  DRONE_PANEL_COLOR,
  DRONE_GOLD,
  DRONE_LENS_COLOR,
  DRONE_LENS_RADIUS_M,
  DRONE_LENS_METALNESS,
  DRONE_LENS_ROUGHNESS,
  DRONE_GOLD_EMISSIVE_INTENSITY,
  scrollDroneGold,
} from '../../lib/drones/drone-look';
import { texturePath } from '../../lib/textures/catalog';
import { resolveCharacterPose, characterHeadPose } from '../../lib/drones/character-anchor';
import { PLANET_SURFACE_EMISSIVE_INTENSITY } from '../../lib/ships/glow';

// Gentle hover bob on top of the agent's formation slot (visual only —
// the agent state is untouched, so the follow math stays testable).
const DRONE_BOB_AMPLITUDE_M = 0.05;
const DRONE_BOB_SPEED = 1.2;

// One drone body. The lens faces +Z; the group looks at the camera
// every frame, so the lens always faces the walker.
function DroneBody({ droneId, active, bodyMat, goldMat, inlayMat, lensMat, onSelect }) {
  const handleTap = (event) => {
    if (!onSelect) return; // non-hub hosts: never eat a scene tap
    event.stopPropagation();
    onSelect(droneId);
  };
  return (
    <group>
      {/* Body: dark gunmetal sphere in the hub body wrap. */}
      <mesh material={bodyMat} onPointerDown={handleTap}>
        <sphereGeometry args={[DRONE_BODY_RADIUS_M, 32, 32]} />
      </mesh>
      {/* Panel lines: two thin dark seams around the sphere. */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[DRONE_BODY_RADIUS_M * 1.001, 0.006, 8, 48]} />
        <meshStandardMaterial color={DRONE_PANEL_COLOR} metalness={0.7} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[DRONE_BODY_RADIUS_M * 1.001, 0.006, 8, 48]} />
        <meshStandardMaterial color={DRONE_PANEL_COLOR} metalness={0.7} roughness={0.5} />
      </mesh>
      {/* Omega double-arch inlays: two glowing gold half-arcs on the front. */}
      <mesh material={inlayMat} position={[-0.085, -0.02, DRONE_BODY_RADIUS_M * 0.86]}>
        <torusGeometry args={[0.075, 0.012, 8, 32, Math.PI]} />
      </mesh>
      <mesh material={inlayMat} position={[0.085, -0.02, DRONE_BODY_RADIUS_M * 0.86]}>
        <torusGeometry args={[0.075, 0.012, 8, 32, Math.PI]} />
      </mesh>
      {/* Lens: glossy black disc — the one-way mirror. The hub lens wrap
          carries the gold omega inside it; the mirror stays real. */}
      <mesh material={lensMat} position={[0, -0.02, DRONE_BODY_RADIUS_M * 0.98]}>
        <circleGeometry args={[DRONE_LENS_RADIUS_M, 32]} />
      </mesh>
      {/* Gold ring on the drone holding the live feed angle — a state
          indicator, not a surface, so it keeps plain gold. */}
      {active && (
        <mesh material={goldMat} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[DRONE_BODY_RADIUS_M * 1.18, 0.01, 8, 48]} />
        </mesh>
      )}
    </group>
  );
}

export default function DroneSwarm({
  onDroneSelect, activeAngle,
  anchorRef = null, getPose = null, yOffset = 0, scale = 1, visible = true,
}) {
  const swarmRef = useRef(null);
  const groupRefs = useRef([]);
  const bodyTexRef = useRef(null);
  const [wrapTex, setWrapTex] = useState({ body: null, lens: null, inlay: null });

  // The hub drone wraps, loaded once (the lava-rock hook shape:
  // null until they land, plain gunmetal/gold/mirror meanwhile —
  // never a hole). This component sits OUTSIDE the Suspense
  // boundary in HomeScene, so it loads with a TextureLoader, not
  // useTexture.
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const loaded = {};
    const loadOne = (key, catalogId) => {
      const url = texturePath(catalogId);
      if (!url) return;
      const tex = loader.load(url, () => {
        if (!cancelled) setWrapTex((prev) => ({ ...prev, [key]: tex }));
      });
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      if (key === 'body') {
        // The body wrap scrolls UP rapidly (the living wrap).
        tex.repeat.set(2, 1);
        bodyTexRef.current = tex;
      }
      loaded[key] = tex;
    };
    loadOne('body', 'drone-body');
    loadOne('lens', 'drone-lens');
    loadOne('inlay', 'drone-omega-inlay');
    return () => {
      cancelled = true;
      Object.values(loaded).forEach((tex) => tex.dispose());
      bodyTexRef.current = null;
    };
  }, []);

  // Body material: the hub body wrap is map AND emissiveMap (the
  // lava-rock shape) — gold streaks glow, the dark ground does not.
  // The graphic reads true (white), at the established 0.9.
  const bodyMat = useMemo(() => {
    if (!wrapTex.body) {
      return new THREE.MeshStandardMaterial({
        color: DRONE_BODY_COLOR,
        metalness: 0.85,
        roughness: 0.35,
      });
    }
    return new THREE.MeshStandardMaterial({
      map: wrapTex.body,
      emissiveMap: wrapTex.body,
      emissive: '#ffffff',
      emissiveIntensity: 0.9,
      color: '#ffffff',
      metalness: 0.85,
      roughness: 0.35,
    });
  }, [wrapTex.body]);

  // Plain gold — the live-feed ring only (a state indicator, not a
  // surface, so it never wears a texture).
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: DRONE_GOLD,
        emissive: DRONE_GOLD,
        emissiveIntensity: DRONE_GOLD_EMISSIVE_INTENSITY,
        metalness: 0.6,
        roughness: 0.3,
      }),
    [],
  );

  // Omega inlay material: the hub inlay wrap is map AND emissiveMap
  // at the established 1.6. Plain gold until it lands.
  const inlayMat = useMemo(() => {
    if (!wrapTex.inlay) return goldMat;
    return new THREE.MeshStandardMaterial({
      map: wrapTex.inlay,
      emissiveMap: wrapTex.inlay,
      emissive: '#ffffff',
      emissiveIntensity: DRONE_GOLD_EMISSIVE_INTENSITY,
      color: '#ffffff',
      metalness: 0.6,
      roughness: 0.3,
    });
  }, [wrapTex.inlay, goldMat]);

  // Lens material: the one-way mirror (glossy black, metalness 1.0,
  // roughness 0.08). The hub lens wrap carries the gold omega inside
  // it — map AND emissiveMap at the planets-light 0.6, so the lens
  // reads from a distance. Plain mirror until it lands.
  const lensMat = useMemo(() => {
    if (!wrapTex.lens) {
      return new THREE.MeshStandardMaterial({
        color: DRONE_LENS_COLOR,
        metalness: DRONE_LENS_METALNESS,
        roughness: DRONE_LENS_ROUGHNESS,
      });
    }
    return new THREE.MeshStandardMaterial({
      map: wrapTex.lens,
      emissiveMap: wrapTex.lens,
      emissive: '#ffffff',
      emissiveIntensity: PLANET_SURFACE_EMISSIVE_INTENSITY,
      color: '#ffffff',
      metalness: DRONE_LENS_METALNESS,
      roughness: DRONE_LENS_ROUGHNESS,
    });
  }, [wrapTex.lens]);

  useEffect(
    () => () => {
      bodyMat.dispose();
      goldMat.dispose();
      if (inlayMat !== goldMat) inlayMat.dispose();
      lensMat.dispose();
    },
    [bodyMat, goldMat, inlayMat, lensMat],
  );

  // GLOW RULE (Merlin, Dec 8): the body, gold inlay, omega inlay
  // and lens all brighten with distance, up to the one unified
  // maximum. The materials are shared across the swarm, so they
  // anchor to the first drone's group — the formation flies
  // together, all roughly the same distance from the camera.
  // A material that does not glow yet (a wrap that has not
  // loaded) is left alone by the driver until its emissiveMap
  // lands.
  useEffect(() => {
    const anchor = groupRefs.current[0];
    if (!anchor) return undefined;
    const offs = [bodyMat, goldMat, inlayMat, lensMat]
      .filter((m) => m && m.emissiveIntensity !== undefined)
      .map((m) => registerGlowMaterial(m, anchor));
    return () => { offs.forEach((off) => off()); };
  }, [bodyMat, goldMat, inlayMat, lensMat]);

  // Follow the CHARACTER: resolve the character pose live every
  // frame, ease the swarm onto its formation slots above the
  // character, face the lenses at the character's head, and scroll
  // the body wrap UP rapidly. A host anchor with no character
  // right now hides the swarm — it never falls back to the user.
  useFrame((state, delta) => {
    const hasAnchor = Boolean(anchorRef || getPose);
    let pose = resolveCharacterPose({ getPose, anchorRef, yOffset });
    if (!pose && !hasAnchor) {
      // Hub legacy: no avatar body — the walker is the camera's
      // ground position, heading from the view direction.
      const cam = state.camera.position;
      const dir = state.camera.getWorldDirection(new THREE.Vector3());
      pose = {
        x: cam.x, y: cam.y - 1.7, z: cam.z,
        yaw: Math.atan2(-dir.x, -dir.z),
      };
    }
    if (!pose || !visible) {
      groupRefs.current.forEach((g) => { if (g) g.visible = false; });
      if (!pose) swarmRef.current = null;
      return;
    }
    if (!swarmRef.current) swarmRef.current = spawnDroneSwarm(pose, scale);
    updateDroneSwarm(swarmRef.current, pose, delta, scale);
    if (bodyTexRef.current) scrollDroneGold(bodyTexRef.current, delta);
    const elapsed = state.clock.elapsedTime;
    const head = characterHeadPose(pose);
    for (let i = 0; i < swarmRef.current.length; i++) {
      const group = groupRefs.current[i];
      if (!group) continue;
      group.visible = true;
      const drone = swarmRef.current[i];
      group.position.set(drone.position.x, drone.position.y, drone.position.z);
      group.position.y += Math.sin(elapsed * DRONE_BOB_SPEED + i * 1.7) * DRONE_BOB_AMPLITUDE_M * scale;
      group.scale.setScalar(scale);
      group.lookAt(head.x, head.y, head.z);
    }
  });

  return (
    <group>
      {DRONE_FORMATION.map((slot, i) => (
        <group
          key={slot.droneId}
          ref={(group) => {
            groupRefs.current[i] = group;
          }}
        >
          <DroneBody
            droneId={slot.droneId}
            active={activeAngle === slot.angle}
            bodyMat={bodyMat}
            goldMat={goldMat}
            inlayMat={inlayMat}
            lensMat={lensMat}
            onSelect={onDroneSelect}
          />
        </group>
      ))}
    </group>
  );
}
