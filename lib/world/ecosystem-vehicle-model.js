// lib/world/ecosystem-vehicle-model.js — actual GLB for the
// DRIVEN ecosystem vehicle in NYC/Paris (traffic stays wrapped
// instanced bodies for phone memory; the one you drive is the
// real model). Lazy, cached, MeshoptDecoder (Dec 21 lesson:
// meshopt GLBs fail silently without it), metre-scale fit with
// the nose audit honoured. A failed load stays absent — the
// wrapped body remains, never a crash.
import * as THREE from 'three';
import { ecosystemVehicle } from './ecosystem-vehicles.js';
import { effectiveRotY } from '../earth/vehicle-model.js';

const cache = new Map();
const inflight = new Map();

export function getEcosystemModel(id) {
  return cache.has(id) ? cache.get(id) : null;
}

export function ensureEcosystemModel(id) {
  const spec = ecosystemVehicle(id);
  if (!spec || !spec.glbUrl) return Promise.resolve(null);
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  if (inflight.has(id)) return inflight.get(id);
  const p = (async () => {
    try {
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(spec.glbUrl);
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3(); box.getSize(size);
      const longest = Math.max(size.x, size.z) || 1;
      const centre = new THREE.Vector3(); box.getCenter(centre);
      const model = {
        scene: gltf.scene,
        scale: spec.len / longest,
        rotY: effectiveRotY(size.x, size.z, !!spec.noseReversed),
        liftY: -box.min.y, centreX: centre.x, centreZ: centre.z,
      };
      cache.set(id, model);
      return model;
    } catch {
      cache.set(id, null);
      return null;
    } finally {
      inflight.delete(id);
    }
  })();
  inflight.set(id, p);
  return p;
}

/** Attach a fresh clone of the driven model into `group`
 *  (forward +Z). Returns true when the GLB is in. */
export function attachEcosystemModel(group, id) {
  const model = getEcosystemModel(id);
  if (!group || !model) return false;
  const holder = new THREE.Group();
  holder.name = 'ecosystem-glb';
  const inner = model.scene.clone(true);
  inner.rotation.y = model.rotY;
  inner.scale.setScalar(model.scale);
  inner.position.set(-model.centreX * model.scale,
    model.liftY * model.scale, -model.centreZ * model.scale);
  holder.add(inner);
  group.add(holder);
  return true;
}

export function detachEcosystemModel(group) {
  if (!group) return;
  for (const child of [...group.children])
    if (child.name === 'ecosystem-glb') group.remove(child);
}
