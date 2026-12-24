// lib/drones/character-drone-swarm-three.js — the 4 black streaming
// drones in WORLD space for vanilla-three hosts (Merlin, Dec 23
// 2026: "They should follow the users character, not the user").
//
// R3F hosts mount components/drones/CharacterDroneSwarm.jsx; hosts
// that drive THREE imperatively (Renewal, NYC, Paris, Earth 2, …)
// create this swarm, add .group to their scene, and call
// .update(dt, characterPose) every frame with the CHARACTER's pose
// (feet + yaw). No pose = no drones: the swarm hides rather than
// ever following the camera or the screen.
//
// Same body as the hub swarm: dark gunmetal sphere in the
// drone-body wrap (mirrored every edge, gold streaks scrolling up),
// gold omega inlays, glossy black lens with the gold omega inside.
// No antennas, no propellers (drone-look geometry spec).

import * as THREE from 'three';
import {
  DRONE_FORMATION,
  spawnDroneSwarm,
  updateDroneSwarm,
} from './drone-agent.js';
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
} from './drone-look.js';
import { characterHeadPose, normalizeCharacterPose } from './character-anchor.js';
import { texturePath } from '../textures/catalog.js';

const BOB_AMPLITUDE_M = 0.05;
const BOB_SPEED = 1.2;

function loadWrap(loader, catalogId, loaded) {
  const url = texturePath(catalogId);
  if (!url) return null;
  const tex = loader.load(url);
  tex.wrapS = THREE.MirroredRepeatWrapping;
  tex.wrapT = THREE.MirroredRepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  loaded.push(tex);
  return tex;
}

/**
 * Create the swarm. Options: scale (world units per metre for
 * scaled hosts, default 1). Returns { group, update, dispose }.
 * update(dt, pose, elapsed?) — pose is the character at the feet
 * { x, y, z, yaw } (any anchor shape character-anchor accepts);
 * pass null to hide. The group must sit in an unscaled scene root
 * (children carry world coordinates).
 */
export function createCharacterDroneSwarm({ scale = 1 } = {}) {
  const group = new THREE.Group();
  group.name = 'streaming-drones-character';
  const loaded = [];
  const loader = new THREE.TextureLoader();
  const bodyTex = loadWrap(loader, 'drone-body', loaded);
  if (bodyTex) bodyTex.repeat.set(2, 1);
  const lensTex = loadWrap(loader, 'drone-lens', loaded);
  const inlayTex = loadWrap(loader, 'drone-omega-inlay', loaded);

  const bodyMat = new THREE.MeshStandardMaterial(bodyTex ? {
    map: bodyTex, emissiveMap: bodyTex, emissive: '#ffffff',
    emissiveIntensity: 0.9, color: '#ffffff', metalness: 0.85, roughness: 0.35,
  } : { color: DRONE_BODY_COLOR, metalness: 0.85, roughness: 0.35 });
  const panelMat = new THREE.MeshStandardMaterial({
    color: DRONE_PANEL_COLOR, metalness: 0.7, roughness: 0.5,
  });
  const goldMat = new THREE.MeshStandardMaterial(inlayTex ? {
    map: inlayTex, emissiveMap: inlayTex, emissive: '#ffffff',
    emissiveIntensity: DRONE_GOLD_EMISSIVE_INTENSITY,
    color: '#ffffff', metalness: 0.6, roughness: 0.3,
  } : {
    color: DRONE_GOLD, emissive: DRONE_GOLD,
    emissiveIntensity: DRONE_GOLD_EMISSIVE_INTENSITY, metalness: 0.6, roughness: 0.3,
  });
  const lensMat = new THREE.MeshStandardMaterial(lensTex ? {
    map: lensTex, emissiveMap: lensTex, emissive: '#ffffff',
    emissiveIntensity: 0.6, color: '#ffffff',
    metalness: DRONE_LENS_METALNESS, roughness: DRONE_LENS_ROUGHNESS,
  } : {
    color: DRONE_LENS_COLOR,
    metalness: DRONE_LENS_METALNESS, roughness: DRONE_LENS_ROUGHNESS,
  });

  const R = DRONE_BODY_RADIUS_M;
  const geos = [
    new THREE.SphereGeometry(R, 24, 24),
    new THREE.TorusGeometry(R * 1.001, 0.006, 8, 40),
    new THREE.TorusGeometry(0.075, 0.012, 8, 24, Math.PI),
    new THREE.CircleGeometry(DRONE_LENS_RADIUS_M, 24),
  ];
  const bodies = DRONE_FORMATION.map((slot) => {
    const drone = new THREE.Group();
    drone.name = slot.droneId;
    const body = new THREE.Mesh(geos[0], bodyMat);
    drone.add(body);
    const seam = new THREE.Mesh(geos[1], panelMat);
    seam.rotation.x = Math.PI / 2;
    drone.add(seam);
    const seam2 = new THREE.Mesh(geos[1], panelMat);
    seam2.rotation.y = Math.PI / 2;
    drone.add(seam2);
    for (const side of [-1, 1]) {
      const arch = new THREE.Mesh(geos[2], goldMat);
      arch.position.set(side * 0.085, -0.02, R * 0.86);
      drone.add(arch);
    }
    const lens = new THREE.Mesh(geos[3], lensMat);
    lens.position.set(0, -0.02, R * 0.98);
    drone.add(lens);
    drone.scale.setScalar(scale);
    group.add(drone);
    return drone;
  });

  let swarm = null;
  let elapsed = 0;
  const reduced = typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function update(dt, anchor, yOffset = 0) {
    const pose = normalizeCharacterPose(anchor, yOffset);
    if (!pose) {
      group.visible = false;
      swarm = null;
      return false;
    }
    group.visible = true;
    const step = Math.min(Math.max(dt || 0, 0), 0.05);
    elapsed += step;
    if (!swarm) swarm = spawnDroneSwarm(pose, scale);
    updateDroneSwarm(swarm, pose, step, scale);
    if (bodyTex && !reduced) scrollDroneGold(bodyTex, step);
    const head = characterHeadPose(pose);
    bodies.forEach((drone, i) => {
      const p = swarm[i].position;
      drone.position.set(
        p.x,
        p.y + (reduced ? 0 : Math.sin(elapsed * BOB_SPEED + i * 1.7) * BOB_AMPLITUDE_M * scale),
        p.z,
      );
      drone.lookAt(head.x, head.y, head.z);
    });
    return true;
  }

  function dispose() {
    geos.forEach((g) => g.dispose());
    [bodyMat, panelMat, goldMat, lensMat].forEach((m) => m.dispose());
    loaded.forEach((t) => t.dispose());
    if (group.parent) group.parent.remove(group);
  }

  group.visible = false;
  return { group, update, dispose };
}
