// lib/creatures/drop-field.js — the visible half of universal
// creature drops (Merlin, Dec 16 2026): a killed creature drops its
// planet's element as a glowing shard where it fell; walking over
// it collects it into the one backpack stack (lib/creatures/drops.js
// owns the element/qty/stack law — no wallet currency is minted).
// Plain-THREE field so non-R3F realms and R3F realms share it; the
// ghost/soul chain is untouched (callers still record the soul).
import { dropForKill, dropCollected, stackDrop } from './drops.js';
import { updateBackpack } from '../backpack/store.js';

export const ELEMENT_COLORS = Object.freeze({
  earth: 0x9a7a4a, air: 0xcfe8ff, fire: 0xff7a3c,
  water: 0x4db8ff, mercury: 0xd7dde6, aether: 0xc792ff,
});

export const ELEMENT_NAMES = Object.freeze({
  earth: 'Earth Essence', air: 'Air Essence', fire: 'Fire Essence',
  water: 'Water Essence', mercury: 'Mercury Essence', aether: 'Aether Essence',
});

/** scene: THREE.Scene/Group. planet: drops.js element key.
 *  onCollect(drop) optional toast hook (stacking already done). */
export function createElementDropField(THREE, scene, planet, onCollect) {
  const group = new THREE.Group();
  scene.add(group);
  const drops = [];
  let seq = 0;
  const geo = new THREE.OctahedronGeometry(0.34);
  return {
    group,
    count: () => drops.length,
    spawn(x, y, z, creatureId = '', boss = false) {
      const drop = dropForKill({ planet, creatureId, boss });
      const mat = new THREE.MeshBasicMaterial({
        color: ELEMENT_COLORS[drop.element] || ELEMENT_COLORS.aether,
        fog: false, toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, (y || 0) + 0.85, z);
      group.add(mesh);
      drops.push({ ...drop, id: `drop-${seq++}`, x, y: y || 0, z, mesh, t: Math.random() * 6.28 });
      return drop;
    },
    /** Bob/spin shards; walk-over (1.8 m) collects + stacks. */
    update(playerPos, dt) {
      if (!drops.length) return;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.t += dt || 0;
        d.mesh.position.y = d.y + 0.85 + Math.sin(d.t * 3) * 0.16;
        d.mesh.rotation.y += (dt || 0) * 2.6;
        const near = playerPos && (Math.abs(d.y) > 2
          ? Math.hypot(d.x - playerPos.x, d.y - (playerPos.y || 0), d.z - playerPos.z) <= 3
          : dropCollected(d, playerPos, 1.8));
        if (near) {
          try { updateBackpack((rec) => stackDrop(rec, d)); } catch { /* pack unavailable */ }
          if (onCollect) { try { onCollect(d); } catch { /* toast only */ } }
          group.remove(d.mesh);
          d.mesh.material.dispose();
          drops.splice(i, 1);
        }
      }
    },
    dispose() {
      for (const d of drops) { group.remove(d.mesh); d.mesh.material.dispose(); }
      drops.length = 0;
      geo.dispose();
      scene.remove(group);
    },
  };
}
