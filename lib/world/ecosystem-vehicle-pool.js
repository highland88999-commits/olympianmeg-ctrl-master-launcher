// lib/world/ecosystem-vehicle-pool.js — NO FLAT CARS (Merlin
// Dec 21 2026). Traffic + parked vehicles render as actual
// models: GLB clones for the Earth fleet/landspeeder, detailed
// procedural bodies (body, cabin, wheels, sign, glow strip) for
// city machines/lightcycle. A bounded pool poses the nearest
// vehicles; far ones wait their turn instead of reading as flat
// boxes. Models lazy-load per type present, MeshoptDecoder in
// the loader (ecosystem-vehicle-model).
import * as THREE from 'three';
import { ecosystemVehicle } from './ecosystem-vehicles.js';
import {
  ensureEcosystemModel, getEcosystemModel,
} from './ecosystem-vehicle-model.js';

function proceduralVehicle(spec) {
  const g = new THREE.Group();
  const paint = new THREE.MeshLambertMaterial({
    color: spec.colour,
    emissive: spec.glow || 0x000000,
    emissiveIntensity: spec.glow ? 0.8 : 0,
  });
  const dark = new THREE.MeshLambertMaterial({ color: 0x14181e });
  const glass = new THREE.MeshLambertMaterial({ color: 0x2a3644 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h * 0.55, spec.len), paint);
  body.position.y = 0.32 + spec.h * 0.28;
  g.add(body);
  const nose = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w * 0.92, spec.h * 0.34, spec.len * 0.22), paint);
  nose.position.set(0, 0.32 + spec.h * 0.2, spec.len * 0.42);
  g.add(nose);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w * 0.86, spec.h * 0.42, spec.len * 0.48), glass);
  cabin.position.set(0, 0.32 + spec.h * 0.72, -spec.len * 0.05);
  g.add(cabin);
  if (spec.sign) {
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.4),
      new THREE.MeshBasicMaterial({ color: 0xfff2d8 }));
    sign.position.set(0, 0.45 + spec.h, -spec.len * 0.05);
    g.add(sign);
  }
  if (spec.glow) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w + 0.06, 0.07, spec.len * 0.96),
      new THREE.MeshBasicMaterial({ color: spec.glow }));
    strip.position.y = 0.3;
    g.add(strip);
  }
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
  for (const [wx, wz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const wheel = new THREE.Mesh(wheelGeo, dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx * (spec.w / 2 - 0.08), 0.32,
      wz * (spec.len / 2 - 0.75));
    g.add(wheel);
  }
  return g;
}

function modelClone(spec) {
  const model = getEcosystemModel(spec.id);
  if (!model) return null;
  const holder = new THREE.Group();
  const inner = model.scene.clone(true);
  inner.rotation.y = model.rotY;
  inner.scale.setScalar(model.scale);
  inner.position.set(-model.centreX * model.scale,
    model.liftY * model.scale, -model.centreZ * model.scale);
  holder.add(inner);
  return holder;
}

/**
 * Pool of posed vehicle models. update(list, player, groundYAt):
 * list entries {type,x,z,heading,len}; nearest `max` render.
 */
export function createVehicleModelPool(scene, { max = 26 } = {}) {
  const slots = [];
  for (let i = 0; i < max; i++) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);
    slots.push({ group, type: null, child: null });
  }
  const wanted = new Set();
  return {
    update(list, player, groundYAt = () => 0) {
      const near = [...list]
        .map((v) => ({ v, d: Math.hypot(v.x - player.x, v.z - player.z) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, max);
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        const item = near[i];
        if (!item) { slot.group.visible = false; slot.type = null; continue; }
        const { v } = item;
        const spec = ecosystemVehicle(v.type);
        if (slot.type !== spec.id) {
          if (slot.child) { slot.group.remove(slot.child); slot.child = null; }
          slot.type = spec.id;
          if (spec.glbUrl && !getEcosystemModel(spec.id)) {
            if (!wanted.has(spec.id)) {
              wanted.add(spec.id);
              ensureEcosystemModel(spec.id);
            }
            slot.group.visible = false; // no flat stand-in
            slot.type = null; // retry next frame once loaded
            continue;
          }
          slot.child = spec.glbUrl ? modelClone(spec) : proceduralVehicle(spec);
          if (slot.child) slot.group.add(slot.child);
        }
        if (!slot.child) { slot.group.visible = false; continue; }
        slot.group.visible = true;
        slot.group.position.set(v.x,
          groundYAt(v.x, v.z) + (spec.hoverM || 0), v.z);
        slot.group.rotation.y = v.heading || 0;
      }
    },
    dispose() {
      for (const slot of slots) scene.remove(slot.group);
    },
  };
}
