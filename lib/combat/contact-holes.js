// lib/combat/contact-holes.js — bullet contact holes (Merlin,
// Dec 21 2026: "Upon contact they leave a hole (health
// regeneration closes holes?)"). Yes: a body hole is a wound tied
// to the health it took. As that character/creature regenerates
// health back above the level the hit left them at, the hole
// shrinks in proportion; at full health it is closed and gone.
// World holes (ground/wall/vehicle surface) have no health, so
// they weather away slowly instead. One law every realm: hosts
// report contact (point + normal + target health), this module
// owns the hole records, the closing math, and the decal meshes.
// Numbers DERIVED for Merlin to ratify/retune in this file.

export const CONTACT_HOLE_CAPS = Object.freeze({ body: 48, world: 96 });
export const WORLD_HOLE_LIFE_MS = 60000; // derived: full size, then fade
export const WORLD_HOLE_FADE_MS = 20000; // derived
export const BODY_HOLE_MAX_MS = 180000; // derived safety cap if never healed

// Hole radius (m) by weapon class at reference damage 20, scaled
// gently by landed damage. Bullets puncture small; cannon/blast
// crater; blade/saber leave a slit (rendered squashed).
const HOLE_RADIUS = Object.freeze({
  firearm: 0.045, bullet: 0.045, native: 0.06, bolt: 0.06,
  arrow: 0.035, bow: 0.035, spear: 0.05, staff: 0.09,
  blast: 0.16, cannon: 0.2, cannonball: 0.2,
  blade: 0.11, saber: 0.11, axe: 0.13, blunt: 0.1, cane: 0.08,
});
const SLIT_CLASSES = new Set(['blade', 'saber', 'axe']);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function holeRadiusFor(weaponClass, damage = 20) {
  const base = HOLE_RADIUS[weaponClass] || 0.06;
  const scale = clamp(Math.sqrt(Math.max(1, damage || 20) / 20), 0.6, 2.2);
  return base * scale;
}

let holeSeq = 0;
/**
 * One contact hole. kind 'body' (character/creature/player) or
 * 'world' (ground/wall/surface). Body holes carry the wound:
 * hpDamage taken and hpAfter the level the hit left — regen
 * above hpAfter closes the hole proportionally.
 * anchor (optional) is a live {x,y,z,heading} the hole follows
 * (a walking NPC); offset is in anchor-local space.
 */
export function createContactHole({
  kind = 'world', weaponClass = 'firearm', damage = 20,
  hpDamage = null, hpAfter = null, maxHp = null, currentHp = null,
  point = null, normal = null, targetId = null, realm = null,
  anchor = null, offset = null, now = Date.now(),
} = {}) {
  holeSeq += 1;
  return {
    id: `hole-${holeSeq}`,
    kind: kind === 'body' ? 'body' : 'world',
    weaponClass,
    slit: SLIT_CLASSES.has(weaponClass),
    radius: holeRadiusFor(weaponClass, damage),
    damage: Math.max(0, damage || 0),
    hpDamage: hpDamage == null ? Math.max(0, damage || 0) : Math.max(0, hpDamage),
    hpAfter: hpAfter == null ? null : Math.max(0, hpAfter),
    maxHp: maxHp == null ? null : Math.max(1, maxHp),
    currentHp: currentHp == null ? hpAfter : currentHp,
    point: point ? { x: point.x || 0, y: point.y || 0, z: point.z || 0 } : null,
    normal: normal ? { x: normal.x || 0, y: normal.y || 0, z: normal.z || 0 } : null,
    targetId, realm, anchor, offset,
    createdAt: now,
  };
}

/**
 * How open a body hole is (0 closed .. 1 fresh). Regen closes:
 * health regained above hpAfter heals this wound's share.
 * Full health = closed. Death = fully open. No health known =
 * stays open (honest: nothing regenerated it shut).
 */
export function bodyHoleOpenness(hole, currentHp = hole?.currentHp, now = Date.now()) {
  if (!hole) return 0;
  if (now - hole.createdAt > BODY_HOLE_MAX_MS) return 0;
  if (currentHp == null || hole.hpAfter == null) return 1;
  if (hole.maxHp != null && currentHp >= hole.maxHp) return 0;
  if (currentHp <= hole.hpAfter) return 1;
  const wound = Math.max(1, hole.hpDamage || hole.damage || 1);
  return clamp(1 - (currentHp - hole.hpAfter) / wound, 0, 1);
}

/** World holes weather: full, then shrink/fade out. */
export function worldHoleOpenness(hole, now = Date.now()) {
  if (!hole) return 0;
  const age = now - hole.createdAt;
  if (age <= WORLD_HOLE_LIFE_MS) return 1;
  return clamp(1 - (age - WORLD_HOLE_LIFE_MS) / WORLD_HOLE_FADE_MS, 0, 1);
}

export function holeOpenness(hole, currentHp, now = Date.now()) {
  return hole && hole.kind === 'body'
    ? bodyHoleOpenness(hole, currentHp, now)
    : worldHoleOpenness(hole, now);
}

/** Capped hole pool: oldest recycled, never unbounded on phone. */
export class ContactHoleStore {
  constructor(caps = CONTACT_HOLE_CAPS) {
    this.caps = caps;
    this.holes = [];
  }
  add(hole) {
    if (!hole) return null;
    this.holes.push(hole);
    for (const kind of ['body', 'world']) {
      const ofKind = this.holes.filter((h) => h.kind === kind);
      const excess = ofKind.length - (this.caps[kind] || 48);
      if (excess > 0) {
        const drop = new Set(ofKind.slice(0, excess).map((h) => h.id));
        this.holes = this.holes.filter((h) => !drop.has(h.id));
      }
    }
    return hole;
  }
  /** Regen/heal reports land here: every hole on that target
   *  re-reads its openness from the new health level. */
  updateTargetHealth(targetId, currentHp, maxHp = null) {
    if (targetId == null) return;
    for (const h of this.holes) {
      if (h.targetId === targetId && h.kind === 'body') {
        h.currentHp = currentHp;
        if (maxHp != null) h.maxHp = maxHp;
      }
    }
  }
  prune(now = Date.now()) {
    this.holes = this.holes.filter((h) => holeOpenness(h, h.currentHp, now) > 0.01);
    return this.holes;
  }
  list({ realm = null, realms = null, now = Date.now() } = {}) {
    this.prune(now);
    const want = realms || (realm ? [realm] : null);
    // Exact realm match: holes never leak between worlds.
    return want ? this.holes.filter((h) => want.includes(h.realm)) : [...this.holes];
  }
  clear() { this.holes = []; }
}

/** The one shared pool every realm's contact lands in. Scenes
 *  sync decals from it filtered by their realm tag. */
export const globalContactHoles = new ContactHoleStore();

/**
 * Report a contact: records the hole in the shared pool and
 * broadcasts 'olympus:contact-hole' for avatar/scene hosts that
 * render their own bodies. Returns the hole.
 */
export function reportContactHole(detail = {}) {
  const hole = createContactHole(detail);
  globalContactHoles.add(hole);
  try {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('olympus:contact-hole', { detail: hole }));
    }
  } catch {}
  return hole;
}

// --- Decal rendering (THREE passed in, no import) ----------------
const texCache = new Map();
export function contactHoleTexture(THREE, kind = 'world') {
  if (!THREE || typeof document === 'undefined') return null;
  if (texCache.has(kind)) return texCache.get(kind);
  try {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    const body = kind === 'body';
    // Scorched / torn rim fading out, dark puncture centre.
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(5,2,2,1)');
    g.addColorStop(0.32, body ? 'rgba(46,6,8,0.98)' : 'rgba(18,14,10,0.98)');
    g.addColorStop(0.55, body ? 'rgba(96,18,20,0.75)' : 'rgba(52,44,34,0.7)');
    g.addColorStop(0.8, body ? 'rgba(70,14,16,0.28)' : 'rgba(40,34,26,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    // Radial cracks / tears from the puncture.
    x.strokeStyle = body ? 'rgba(60,8,10,0.8)' : 'rgba(24,20,14,0.85)';
    x.lineWidth = 2.5;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + (body ? 0.4 : 0.1);
      const len = 34 + ((i * 37) % 26);
      x.beginPath();
      x.moveTo(64 + Math.cos(a) * 10, 64 + Math.sin(a) * 10);
      x.lineTo(64 + Math.cos(a + 0.18) * len, 64 + Math.sin(a + 0.18) * len);
      x.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(kind, tex);
    return tex;
  } catch { return null; }
}

const HOLE_GEO_KEY = '__olympusContactHoleGeo';
function holeGeometry(THREE) {
  if (!THREE[HOLE_GEO_KEY]) THREE[HOLE_GEO_KEY] = new THREE.CircleGeometry(1, 20);
  return THREE[HOLE_GEO_KEY];
}

/**
 * Sync decal meshes in `group` to the store: creates, follows
 * anchors, shrinks as regen closes body holes, removes closed /
 * weathered holes. healthFor(hole) may override currentHp.
 * Cheap: capped pool, shared geometry/textures.
 */
export function syncContactHoleMeshes(THREE, group, store = globalContactHoles, {
  realm = null, realms = null, now = Date.now(), healthFor = null,
} = {}) {
  if (!THREE || !group) return 0;
  const holes = store.list({ realm, realms, now });
  const live = new Set(holes.map((h) => h.id));
  for (const child of [...group.children]) {
    if (!live.has(child.userData.contactHoleId)) {
      group.remove(child);
      if (child.material) child.material.dispose();
    }
  }
  const byId = new Map(group.children.map((c) => [c.userData.contactHoleId, c]));
  const up = new THREE.Vector3(0, 0, 1);
  for (const hole of holes) {
    let mesh = byId.get(hole.id);
    if (!mesh) {
      mesh = new THREE.Mesh(holeGeometry(THREE), new THREE.MeshBasicMaterial({
        map: contactHoleTexture(THREE, hole.kind),
        transparent: true, depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      mesh.userData.contactHoleId = hole.id;
      mesh.renderOrder = 4;
      group.add(mesh);
    }
    const hp = healthFor ? healthFor(hole) : hole.currentHp;
    const open = holeOpenness(hole, hp, now);
    // Position: anchored holes follow their body; fixed holes
    // sit at the contact point, nudged off the surface.
    let px; let py; let pz;
    if (hole.anchor) {
      const a = hole.anchor;
      const o = hole.offset || { x: 0, y: 1.2, z: 0.24 };
      const heading = a.heading || 0;
      const sin = Math.sin(heading); const cos = Math.cos(heading);
      px = (a.x || 0) + o.x * cos + o.z * sin;
      py = (a.y || 0) + o.y;
      pz = (a.z || 0) - o.x * sin + o.z * cos;
    } else if (hole.point) {
      const n = hole.normal || { x: 0, y: 1, z: 0 };
      px = hole.point.x + n.x * 0.02;
      py = hole.point.y + n.y * 0.02;
      pz = hole.point.z + n.z * 0.02;
    } else {
      mesh.visible = false;
      continue;
    }
    mesh.visible = open > 0.01;
    mesh.position.set(px, py, pz);
    const n = hole.normal;
    if (n && (n.x || n.y || n.z)) {
      mesh.quaternion.setFromUnitVectors(up,
        new THREE.Vector3(n.x, n.y, n.z).normalize());
    } else if (hole.anchor) {
      mesh.rotation.set(0, hole.anchor.heading || 0, 0);
    }
    const r = hole.radius * (0.35 + 0.65 * open);
    mesh.scale.set(r, hole.slit ? r * 0.38 : r, 1);
    mesh.material.opacity = 0.95 * Math.min(1, open * 1.6);
  }
  return holes.length;
}
