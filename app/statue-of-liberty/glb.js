// STATUE OF LIBERTY — procedural GLB export.
// An honest, dependency-free .glb writer: the monument is built in-page as a
// low-poly procedural mesh (no external model, no CDN), then serialized to
// binary glTF 2.0. Pure, DOM-free — fully headless-testable. The page wraps
// buildStatueGlb() in a Blob download; liberty3d.js loads the same bytes
// through GLTFLoader and dresses each named material in its real wrap.
//
// Dec 16 2026 (Merlin, from his phone footage: "green cone, no
// robe/crown/tablet, flame static"): the form was rebuilt so she reads
// as Lady Liberty, and the wraps can actually show —
//   * UVs (TEXCOORD_0) on every primitive. Before this the GLB had NO
//     UVs at all, so every assigned wrap sampled one texel and the
//     statue stayed a flat green cone no matter what was wired.
//   * Robe: fluted, twisting fold ridges (not a smooth cone), a
//     diagonal sash drape, a flared hem, a narrower waist.
//   * Crown: a real diadem band with seven long spikes fanning in the
//     frontal plane so they read from the harbour side.
//   * Tablet: bigger, framed, cradled in the left arm.
//   * Torch: handle + cup here; the FLAME is deliberately NOT in the
//     GLB — liberty3d.js builds it as its own mesh so it can roll and
//     flicker always (day and night), which a merged static primitive
//     never could.
//   * Pedestal: stepped stone on an 11-point star-fort base (Fort
//     Wood), with a cornice and recessed panels.
//   * Materials split per wrap surface: verdigris-copper (robe/body),
//     liberty-crown, liberty-tablet, pedestal-stone, gold-flame (cup).

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- materials
const MATERIALS = [
  {
    name: "verdigris-copper",
    baseColorFactor: [0.36, 0.55, 0.45, 1.0],
    metallicFactor: 0.35,
    roughnessFactor: 0.65,
  },
  {
    name: "pedestal-stone",
    baseColorFactor: [0.55, 0.53, 0.49, 1.0],
    metallicFactor: 0.0,
    roughnessFactor: 0.9,
  },
  {
    name: "gold-flame",
    baseColorFactor: [1.0, 0.84, 0.38, 1.0],
    metallicFactor: 0.85,
    roughnessFactor: 0.3,
  },
  {
    name: "liberty-crown",
    baseColorFactor: [0.4, 0.58, 0.48, 1.0],
    metallicFactor: 0.35,
    roughnessFactor: 0.6,
  },
  {
    name: "liberty-tablet",
    baseColorFactor: [0.38, 0.56, 0.46, 1.0],
    metallicFactor: 0.3,
    roughnessFactor: 0.7,
  },
];
const MAT_COPPER = 0;
const MAT_STONE = 1;
const MAT_GOLD = 2;
const MAT_CROWN = 3;
const MAT_TABLET = 4;

// Torch cup centre — liberty3d.js anchors the animated flame here.
export const TORCH_CUP = [1.44, 12.72, 0];
export const CROWN_SPIKE_COUNT = 7;

// ---------------------------------------------------------------- primitives
// All generators return { positions, uvs, indices } with one UV pair per
// vertex, so wraps tile (mirrored repeat in the renderer) instead of
// collapsing to a single texel.

export function genBox(w, h, d) {
  const x = w / 2;
  const y = h / 2;
  const z = d / 2;
  const positions = [
    -x, -y, -z, x, -y, -z, x, y, -z, -x, y, -z, // back
    -x, -y, z, x, -y, z, x, y, z, -x, y, z, // front
    -x, -y, -z, -x, y, -z, -x, y, z, -x, -y, z, // left
    x, -y, -z, x, y, -z, x, y, z, x, -y, z, // right
    -x, -y, -z, x, -y, -z, x, -y, z, -x, -y, z, // bottom
    -x, y, -z, x, y, -z, x, y, z, -x, y, z, // top
  ];
  const uvs = [];
  for (let f = 0; f < 6; f++) uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
  const indices = [];
  for (let f = 0; f < 6; f++) {
    const o = f * 4;
    indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return { positions, uvs, indices };
}

export function genCylinder(topR, botR, h, seg = 14, uRepeat = 3) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const y = h / 2;
  // side wall
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    positions.push(c * topR, y, s * topR, c * botR, -y, s * botR);
    uvs.push((i / seg) * uRepeat, 1, (i / seg) * uRepeat, 0);
  }
  for (let i = 0; i < seg; i++) {
    const o = i * 2;
    indices.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  // caps
  const addCap = (r, cy, flip) => {
    const base = positions.length / 3;
    positions.push(0, cy, 0);
    uvs.push(0.5, 0.5);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      positions.push(Math.cos(a) * r, cy, Math.sin(a) * r);
      uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    }
    for (let i = 1; i <= seg; i++) {
      if (flip) indices.push(base, base + i + 1, base + i);
      else indices.push(base, base + i, base + i + 1);
    }
  };
  addCap(topR, y, true);
  addCap(botR, -y, false);
  return { positions, uvs, indices };
}

// Fluted cylinder — the robe. Radius ripples around the circumference
// (fold ridges) and the ripple twists slowly up the height, so the
// drapery falls in spiralling folds instead of a smooth cone. The
// profile bulges at the hem and pinches at the waist via `profile`
// (array of [t01, radiusMul] from bottom to top).
export function genFlutedCylinder(topR, botR, h, seg = 48, folds = 9, foldAmp = 0.09, twist = 0.55) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const rows = 10;
  const profile = [
    [0, 1.12], [0.08, 1.04], [0.3, 0.94], [0.55, 0.86],
    [0.78, 0.84], [0.92, 0.9], [1, 1],
  ];
  const profAt = (t) => {
    for (let i = 1; i < profile.length; i++) {
      if (t <= profile[i][0]) {
        const [t0, m0] = profile[i - 1];
        const [t1, m1] = profile[i];
        return m0 + ((m1 - m0) * (t - t0)) / (t1 - t0);
      }
    }
    return 1;
  };
  for (let row = 0; row <= rows; row++) {
    const t = row / rows; // 0 bottom .. 1 top
    const y = -h / 2 + t * h;
    const baseR = (botR + (topR - botR) * t) * profAt(t);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * TAU;
      const fold = 1 + foldAmp * Math.cos(a * folds + t * twist * TAU * 0.25)
        * (1.15 - t * 0.55); // folds deepest at the hem
      const r = baseR * fold;
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
      uvs.push((i / seg) * 4, t * 2);
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < seg; i++) {
      const o = row * (seg + 1) + i;
      const o2 = o + seg + 1;
      indices.push(o, o + 1, o2, o + 1, o2 + 1, o2);
    }
  }
  return { positions, uvs, indices };
}

export function genSphere(r, segU = 16, segV = 12) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let v = 0; v <= segV; v++) {
    const ph = (v / segV) * Math.PI;
    const sy = Math.cos(ph);
    const sr = Math.sin(ph);
    for (let u = 0; u <= segU; u++) {
      const a = (u / segU) * TAU;
      positions.push(r * sr * Math.cos(a), r * sy, r * sr * Math.sin(a));
      uvs.push((u / segU) * 2, 1 - v / segV);
    }
  }
  for (let v = 0; v < segV; v++) {
    for (let u = 0; u < segU; u++) {
      const o = v * (segU + 1) + u;
      indices.push(o, o + 1, o + segU + 1, o + 1, o + segU + 2, o + segU + 1);
    }
  }
  return { positions, uvs, indices };
}

export function genCone(r, h, seg = 12) {
  return genCylinder(0.001, r, h, seg, 1); // apex approximated as a tiny cap
}

// Star-fort prism — Fort Wood's 11-point star the pedestal stands in.
export function genStarPrism(points, outerR, innerR, h) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const ring = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * TAU + Math.PI / points;
    const r = i % 2 === 0 ? outerR : innerR;
    ring.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const y = h / 2;
  // side walls
  for (let i = 0; i <= ring.length; i++) {
    const [px, pz] = ring[i % ring.length];
    positions.push(px, y, pz, px, -y, pz);
    uvs.push(i * 0.5, 1, i * 0.5, 0);
  }
  for (let i = 0; i < ring.length; i++) {
    const o = i * 2;
    indices.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
  }
  // top fan
  const base = positions.length / 3;
  positions.push(0, y, 0);
  uvs.push(0.5, 0.5);
  for (let i = 0; i <= ring.length; i++) {
    const [px, pz] = ring[i % ring.length];
    positions.push(px, y, pz);
    uvs.push(0.5 + px / (outerR * 2), 0.5 + pz / (outerR * 2));
  }
  for (let i = 1; i <= ring.length; i++) {
    indices.push(base, base + i + 1, base + i);
  }
  return { positions, uvs, indices };
}

// ---------------------------------------------------------------- transforms
// 4x4 column-major matrices, as glTF expects.

export function matIdentity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function matTranslate(x, y, z) {
  const m = matIdentity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

export function matScale(x, y, z) {
  const m = matIdentity();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
}

export function matRotateX(a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
}

export function matRotateY(a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
}

export function matRotateZ(a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function matMul(a, b) {
  // column-major: result = a * b
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

// Cylinder between two points: builds a unit-Y cylinder, rotates +Y onto the
// direction, then translates. Returns a transform matrix.
export function matCylinderBetween(p0, p1) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  const dir = [dx / len, dy / len, dz / len];
  const up = [0, 1, 0];
  const dot = dir[1];
  let rot;
  if (dot > 0.99999) {
    rot = matIdentity();
  } else if (dot < -0.99999) {
    rot = matRotateZ(Math.PI);
  } else {
    const ax = up[1] * dir[2] - up[2] * dir[1];
    const ay = up[2] * dir[0] - up[0] * dir[2];
    const az = up[0] * dir[1] - up[1] * dir[0];
    const ang = Math.acos(Math.max(-1, Math.min(1, dot)));
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const t = 1 - c;
    const n = Math.hypot(ax, ay, az);
    const x = ax / n;
    const y = ay / n;
    const z = az / n;
    rot = [
      t * x * x + c,
      t * x * y + s * z,
      t * x * z - s * y,
      0,
      t * x * y - s * z,
      t * y * y + c,
      t * y * z + s * x,
      0,
      t * x * z + s * y,
      t * y * z - s * x,
      t * z * z + c,
      0,
      0,
      0,
      0,
      1,
    ];
  }
  const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
  return matMul(matTranslate(mid[0], mid[1], mid[2]), matMul(rot, matScale(1, len, 1)));
}

export function transformPoint(m, p) {
  const [x, y, z] = p;
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}

// ---------------------------------------------------------------- statue mesh
// A part: { geo, matrix, material, tag }. Parts merge per material into
// one mesh with one primitive per material. Tags name the anatomy so
// tests can prove crown spikes / robe folds / tablet really exist.

export function buildStatueParts() {
  const parts = [];
  const add = (geo, matrix, material, tag) => parts.push({ geo, matrix, material, tag });

  // ---- pedestal (stone): 11-point star fort + stepped column ----
  add(genStarPrism(11, 4.4, 3.55, 0.55), matTranslate(0, 0.28, 0), MAT_STONE, 'star-fort');
  add(genBox(4.0, 0.6, 4.0), matTranslate(0, 0.85, 0), MAT_STONE, 'pedestal-step');
  add(genBox(3.2, 0.55, 3.2), matTranslate(0, 1.42, 0), MAT_STONE, 'pedestal-step');
  // tapered column with a cornice
  add(genCylinder(1.28, 1.5, 1.9, 4, 2), matMul(matTranslate(0, 2.65, 0), matRotateY(Math.PI / 4)), MAT_STONE, 'pedestal-column');
  add(genBox(2.75, 0.32, 2.75), matTranslate(0, 3.72, 0), MAT_STONE, 'pedestal-cornice');
  // recessed-look panels proud of the column faces
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    const m = matMul(
      matTranslate(Math.sin(a) * 1.06, 2.65, Math.cos(a) * 1.06),
      matRotateY(a),
    );
    add(genBox(1.15, 1.5, 0.08), m, MAT_STONE, 'pedestal-panel');
  }

  // ---- robe (copper): fluted folds, flared hem, pinched waist ----
  add(
    genFlutedCylinder(0.62, 1.18, 4.5, 56, 9, 0.1, 0.55),
    matTranslate(0, 6.05, 0),
    MAT_COPPER,
    'robe-folds',
  );
  // hem flare ring where the robe meets the pedestal
  add(genCylinder(1.3, 1.52, 0.34, 28, 4), matTranslate(0, 3.98, 0), MAT_COPPER, 'robe-hem');
  // torso, narrower than the robe so the waist reads
  add(
    genFlutedCylinder(0.5, 0.64, 1.55, 40, 7, 0.06, 0.3),
    matTranslate(0, 8.95, 0),
    MAT_COPPER,
    'torso',
  );
  // diagonal sash drape across the torso (her stola fold)
  add(
    genBox(0.34, 1.9, 0.16),
    matMul(matTranslate(0.08, 8.95, 0.5), matMul(matRotateZ(0.62), matRotateX(-0.12))),
    MAT_COPPER,
    'robe-sash',
  );
  // shoulder drape over the left shoulder
  add(
    genSphere(0.42, 14, 10),
    matMul(matTranslate(-0.42, 9.55, 0.05), matScale(1, 0.72, 1)),
    MAT_COPPER,
    'shoulder-drape',
  );

  // ---- head + crown ----
  add(
    genSphere(0.46, 18, 14),
    matMul(matTranslate(0, 10.18, 0), matScale(0.92, 1.08, 0.98)),
    MAT_COPPER,
    'head',
  );
  // nose — small, so the face has a front
  add(genCone(0.07, 0.24, 8), matMul(matTranslate(0, 10.14, 0.46), matRotateX(Math.PI / 2.3)), MAT_COPPER, 'nose');
  // hair mass behind the diadem
  add(
    genSphere(0.47, 14, 10),
    matMul(matTranslate(0, 10.34, -0.12), matScale(1, 0.9, 0.9)),
    MAT_CROWN,
    'hair',
  );
  // diadem band — wide and proud so the crown reads at distance
  add(genCylinder(0.56, 0.52, 0.34, 20, 3), matTranslate(0, 10.62, 0), MAT_CROWN, 'crown-diadem');
  // seven spikes fanning in the frontal plane (the harbour view),
  // long enough to silhouette against the sky
  for (let i = 0; i < CROWN_SPIKE_COUNT; i++) {
    const th = ((i - 3) / 3) * 0.95; // -0.95..0.95 rad fan
    const px = Math.sin(th) * 0.52;
    const py = 10.78 + Math.cos(th) * 0.12;
    const pz = -Math.cos(th) * 0.14;
    const m = matMul(
      matTranslate(px, py + 0.42, pz),
      matMul(matRotateZ(-th), matRotateX(-0.1)),
    );
    add(genCone(0.085, 1.05, 8), m, MAT_CROWN, 'crown-spike');
  }

  // ---- left arm cradling the tablet ----
  add(
    genCylinder(0.15, 0.18, 1, 10),
    matCylinderBetween([-0.5, 9.45, 0], [-1.28, 8.55, 0.18]),
    MAT_COPPER,
    'left-arm',
  );
  add(
    genCylinder(0.13, 0.15, 1, 10),
    matCylinderBetween([-1.28, 8.55, 0.18], [-1.52, 7.95, 0.3]),
    MAT_COPPER,
    'left-forearm',
  );
  // tablet — big, framed, tilted up toward the harbour
  const tabletM = matMul(
    matTranslate(-1.62, 8.05, 0.3),
    matMul(matRotateZ(0.22), matRotateX(-0.16)),
  );
  add(genBox(0.88, 1.14, 0.11), tabletM, MAT_TABLET, 'tablet');
  add(
    genBox(0.72, 0.98, 0.05),
    matMul(tabletM, matTranslate(0, 0, 0.07)),
    MAT_TABLET,
    'tablet-face',
  );

  // ---- right arm raised + torch ----
  add(
    genCylinder(0.15, 0.18, 1, 10),
    matCylinderBetween([0.5, 9.45, 0], [1.08, 10.6, 0]),
    MAT_COPPER,
    'right-arm',
  );
  add(
    genCylinder(0.13, 0.15, 1, 10),
    matCylinderBetween([1.08, 10.6, 0], [1.38, 11.75, 0]),
    MAT_COPPER,
    'right-forearm',
  );
  // torch handle
  add(
    genCylinder(0.09, 0.11, 1, 10),
    matCylinderBetween([1.38, 11.75, 0], [1.44, 12.55, 0]),
    MAT_COPPER,
    'torch-handle',
  );
  // torch cup (gold) — the flame itself is animated in liberty3d.js
  add(
    genCylinder(0.3, 0.13, 0.42, 14, 2),
    matTranslate(TORCH_CUP[0], TORCH_CUP[1], TORCH_CUP[2]),
    MAT_GOLD,
    'torch-cup',
  );

  return parts;
}

// ---------------------------------------------------------------- GLB writer

function computeNormals(positions, indices) {
  const n = positions.length / 3;
  const normals = new Float32Array(n * 3);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3;
    const b = indices[i + 1] * 3;
    const c = indices[i + 2] * 3;
    const abx = positions[b] - positions[a];
    const aby = positions[b + 1] - positions[a + 1];
    const abz = positions[b + 2] - positions[a + 2];
    const acx = positions[c] - positions[a];
    const acy = positions[c + 1] - positions[a + 1];
    const acz = positions[c + 2] - positions[a + 2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    normals[a] += nx;
    normals[a + 1] += ny;
    normals[a + 2] += nz;
    normals[b] += nx;
    normals[b + 1] += ny;
    normals[b + 2] += nz;
    normals[c] += nx;
    normals[c + 1] += ny;
    normals[c + 2] += nz;
  }
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]);
    if (l > 1e-12) {
      normals[i * 3] /= l;
      normals[i * 3 + 1] /= l;
      normals[i * 3 + 2] /= l;
    }
  }
  return normals;
}

function mergeParts(parts) {
  // one { positions, uvs, indices } per material
  const groups = MATERIALS.map(() => ({ positions: [], uvs: [], indices: [] }));
  for (const part of parts) {
    const g = groups[part.material];
    const base = g.positions.length / 3;
    const gp = part.geo.positions;
    for (let i = 0; i < gp.length; i += 3) {
      const p = transformPoint(part.matrix, [gp[i], gp[i + 1], gp[i + 2]]);
      g.positions.push(p[0], p[1], p[2]);
    }
    for (const uv of part.geo.uvs) g.uvs.push(uv);
    for (const idx of part.geo.indices) g.indices.push(base + idx);
  }
  return groups;
}

// Returns a Uint8Array with the full .glb binary.
export function buildStatueGlb() {
  const groups = mergeParts(buildStatueParts());

  const binParts = [];
  const bufferViews = [];
  const accessors = [];
  let byteOffset = 0;

  const pushAccessor = (data, componentType, count, type, min, max) => {
    const byteLength = data.byteLength;
    bufferViews.push({ buffer: 0, byteOffset, byteLength });
    binParts.push(data instanceof Uint8Array ? data : new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
    accessors.push({
      bufferView: bufferViews.length - 1,
      byteOffset: 0,
      componentType,
      count,
      type,
      min,
      max,
    });
    byteOffset += byteLength;
    const pad = (4 - (byteLength % 4)) % 4;
    if (pad > 0) {
      bufferViews.push({ buffer: 0, byteOffset, byteLength: pad });
      binParts.push(new Uint8Array(pad));
      byteOffset += pad;
    }
  };

  const primitives = [];
  for (let m = 0; m < groups.length; m++) {
    const g = groups[m];
    if (g.positions.length === 0) continue;
    const pos = new Float32Array(g.positions);
    const nor = computeNormals(g.positions, g.indices);
    const uv = new Float32Array(g.uvs);
    const use32 = pos.length / 3 > 65535;
    const idx = use32
      ? new Uint32Array(g.indices)
      : new Uint16Array(g.indices);
    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        if (pos[i + k] < min[k]) min[k] = pos[i + k];
        if (pos[i + k] > max[k]) max[k] = pos[i + k];
      }
    }
    const posIx = accessors.length;
    pushAccessor(pos, 5126, pos.length / 3, "VEC3", Array.from(min), Array.from(max));
    const norIx = accessors.length;
    pushAccessor(nor, 5126, nor.length / 3, "VEC3");
    const uvIx = accessors.length;
    pushAccessor(uv, 5126, uv.length / 2, "VEC2");
    const idxIx = accessors.length;
    pushAccessor(idx, use32 ? 5125 : 5123, idx.length, "SCALAR");
    primitives.push({
      attributes: { POSITION: posIx, NORMAL: norIx, TEXCOORD_0: uvIx },
      indices: idxIx,
      material: m,
      mode: 4,
    });
  }

  const json = {
    asset: { version: "2.0", generator: "ARGUS procedural GLB writer" },
    scene: 0,
    scenes: [{ name: "Liberty Monument", nodes: [0] }],
    nodes: [{ name: "Statue of Liberty", mesh: 0 }],
    meshes: [{ name: "Liberty Monument", primitives }],
    materials: MATERIALS.map((mt) => ({
      name: mt.name,
      pbrMetallicRoughness: {
        baseColorFactor: mt.baseColorFactor,
        metallicFactor: mt.metallicFactor,
        roughnessFactor: mt.roughnessFactor,
      },
    })),
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
  };

  const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
  const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
  const binTotal = byteOffset;

  const totalLength =
    12 +
    8 +
    jsonBytes.length +
    jsonPad +
    8 +
    binTotal;

  const out = new Uint8Array(totalLength);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true); // "glTF"
  view.setUint32(4, 2, true);
  view.setUint32(8, totalLength, true);
  let o = 12;
  view.setUint32(o, jsonBytes.length + jsonPad, true);
  view.setUint32(o + 4, 0x4e4f534a, true); // "JSON"
  o += 8;
  out.set(jsonBytes, o);
  out.fill(0x20, o + jsonBytes.length, o + jsonBytes.length + jsonPad);
  o += jsonBytes.length + jsonPad;
  view.setUint32(o, binTotal, true);
  view.setUint32(o + 4, 0x004e4942, true); // "BIN\0"
  o += 8;
  for (const part of binParts) {
    out.set(part, o);
    o += part.length;
  }
  return out;
}
