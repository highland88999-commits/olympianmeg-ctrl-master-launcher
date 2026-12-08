// lib/earth2/instancing.js
// INSTANCING (Merlin, Dec 5, 2026 — "Yes please"): static models
// are drawn as InstancedMeshes, one per (asset, area-chunk) —
// CHUNKED, not one whole-forest merged mesh (a whole-forest mesh
// kills per-tree culling: the whole forest draws whenever any of
// it is on screen). InstancedMesh beats a merged mesh for
// identical models: one draw call per mesh, no duplicated
// geometry, tiny memory. The models stay models (the CGI-tree
// swap is NOT ordered) and get a bit smaller at their mount
// (STAGED_TREE_SHRINK in staged-objects.js).
//
// DINOSAURS ARE EXCLUDED: each dino walks, grazes and turns on
// its own — instancing would lock them into one shared pose,
// marching in sync. Only 3–6 are on screen at once, so they are
// not the cost; the hundreds of static copies are.
//
// The scene owns the meshes, the streaming and the sway; this
// module is the pure geometry: chunking, the per-mesh local
// matrices of a normalized base, and the instance-matrix math
// (placement + sway). THREE arrives as R (the repo's pattern —
// loadWeaponGroup does the same), so the helpers stay testable
// in node against the real three.

/** One chunk is ~the 150 m visibility radius: a chunk shows
 *  when the walker comes within 150 m of its bounds, so the
 *  visible set stays what the per-placement cull showed. */
export const INSTANCE_CHUNK_M = 140;

/** The chunk a world point belongs to: "cx,cz" cell coordinates. */
export function chunkKeyFor(x, z, chunkM = INSTANCE_CHUNK_M) {
  return `${Math.floor(x / chunkM)},${Math.floor(z / chunkM)}`;
}

/** The world bounds of a chunk key. */
export function chunkBoundsFor(key, chunkM = INSTANCE_CHUNK_M) {
  const [cx, cz] = String(key).split(',').map(Number);
  return {
    minX: cx * chunkM, minZ: cz * chunkM,
    maxX: (cx + 1) * chunkM, maxZ: (cz + 1) * chunkM,
  };
}

/** True when the walker is within rangeM of the chunk's bounds
 *  (nearest point, not centre — a chunk shows when any of it is
 *  in range, exactly as the per-placement cull did). */
export function chunkNearBounds(bounds, wx, wz, rangeM) {
  const cx = Math.max(bounds.minX, Math.min(wx, bounds.maxX));
  const cz = Math.max(bounds.minZ, Math.min(wz, bounds.maxZ));
  return Math.hypot(wx - cx, wz - cz) < rangeM;
}

/** Distance (m) from a world point to a chunk's bounds (nearest
 *  point, not centre) — 0 inside the chunk. The gradual-spawn
 *  reveal stagger reads this; chunkNearBounds is the boolean
 *  form (distance < rangeM). */
export function chunkDistanceToBounds(bounds, wx, wz) {
  const cx = Math.max(bounds.minX, Math.min(wx, bounds.maxX));
  const cz = Math.max(bounds.minZ, Math.min(wz, bounds.maxZ));
  return Math.hypot(wx - cx, wz - cz);
}

/** True when a base carries a skinned mesh — instancing cannot
 *  pose a skeleton, so the caller falls back to clones. */
export function hasSkinnedMesh(base) {
  let found = false;
  base.traverse((o) => { if (o.isSkinnedMesh) found = true; });
  return found;
}

/**
 * The meshes of a normalized base, with their local matrices.
 * The base sits at the origin (its normalize scale and the
 * baked centering offset already in it), so each mesh's
 * matrixWorld IS its local transform inside one clone. The
 * caller builds one InstancedMesh per part and multiplies each
 * placement matrix by the part matrix — the instance then
 * renders exactly where the clone's mesh rendered.
 * Returns [{ geometry, material, matrix, castShadow,
 * receiveShadow }] — one entry per mesh, single-material only
 * (every static Earth 2 GLB is one mesh, one material, no skin
 * — measured Dec 5, 2026; a multi-material mesh falls back to
 * clones via hasMultiMaterialMesh, below).
 */
export function baseMeshParts(R, root) {
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    out.push({
      geometry: o.geometry,
      material: o.material,
      matrix: o.matrixWorld.clone(),
      castShadow: !!o.castShadow,
      receiveShadow: !!o.receiveShadow,
    });
  });
  return out;
}

/** True when any mesh in the base carries a material array. */
export function hasMultiMaterialMesh(base) {
  let found = false;
  base.traverse((o) => { if (o.isMesh && Array.isArray(o.material)) found = true; });
  return found;
}

/**
 * One instance's matrix: position, Y heading, uniform scale,
 * plus the sway tilt (rotation.x/z in radians — the plant sway,
 * applied at the instance's base exactly as the old root
 * rotation did). The caller multiplies by the part matrix.
 */
export function instanceMatrix(R, place, sway) {
  const m = new R.Matrix4();
  const q = new R.Quaternion().setFromEuler(new R.Euler(
    sway ? (sway.x || 0) : 0,
    place.heading || 0,
    sway ? (sway.z || 0) : 0,
  ));
  const s = place.scale == null ? 1 : place.scale;
  m.compose(new R.Vector3(place.x, place.y, place.z), q, new R.Vector3(s, s, s));
  return m;
}

/**
 * One InstancedMesh per part, sized for count instances.
 * dynamic: the caller rewrites matrices every frame (sway) —
 * the buffer gets the dynamic hint; static meshes keep the
 * default. The meshes share the base's geometry and material:
 * the caller must never dispose them (the base owns them).
 */
export function buildInstancedMeshes(R, parts, count, dynamic = false) {
  return parts.map((part) => {
    const im = new R.InstancedMesh(part.geometry, part.material, Math.max(count, 1));
    im.castShadow = part.castShadow;
    im.receiveShadow = part.receiveShadow;
    im.count = count;
    if (dynamic) im.instanceMatrix.setUsage(R.DynamicDrawUsage);
    im.frustumCulled = true;
    return im;
  });
}

/**
 * Write every instance's matrix into the meshes: for each
 * placement i and each mesh j, meshes[j] gets
 * placementMatrix(i) × parts[j].matrix. swayFor(i) returns the
 * sway tilt for placement i, or null. Then every mesh's
 * instanceMatrix is flagged and its bounding sphere computed
 * (the raycast early-out reads it).
 */
export function setInstanceMatrices(R, meshes, parts, places, swayFor) {
  const placeM = new R.Matrix4();
  const tmp = new R.Matrix4();
  const dummyQ = new R.Quaternion();
  const dummyE = new R.Euler();
  const dummyV = new R.Vector3();
  const dummyS = new R.Vector3();
  places.forEach((place, i) => {
    const sway = typeof swayFor === 'function' ? swayFor(i) : null;
    dummyE.set(sway ? (sway.x || 0) : 0, place.heading || 0, sway ? (sway.z || 0) : 0);
    dummyQ.setFromEuler(dummyE);
    const sc = place.scale == null ? 1 : place.scale;
    dummyS.set(sc, sc, sc);
    dummyV.set(place.x, place.y, place.z);
    placeM.compose(dummyV, dummyQ, dummyS);
    for (let j = 0; j < meshes.length; j++) {
      tmp.multiplyMatrices(placeM, parts[j].matrix);
      meshes[j].setMatrixAt(i, tmp);
    }
  });
  for (const mesh of meshes) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
}
