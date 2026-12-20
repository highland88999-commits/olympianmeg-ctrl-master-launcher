// World Engine — procedural textured planets for the World Builder forge.
// Replaces the bare wireframe sphere preview with a real planet: displaced
// terrain, per-biome vertex colors, an atmosphere shell tinted by the sun
// color, and the golden Ω floating brand stamp.
//
// buildWorld(THREE, params) returns a THREE.Group. Params come from the
// synthesis AI: terrainType, terrainRoughness, sunColor, atmosphereDensity,
// ambientLightIntensity, weatherType.
//
// Seeded terrain (Merlin, 2026-11-30 — "upgrade the world seed to use CGI"):
// when params carry the stamped terrain fields (terrainNoise +
// surfaceFeatures, see lib/world-engine/terrain-seed.js), the fbm noise
// field grows from the seed — different seeds grow genuinely different
// mountains — and the seed's named surface features render as CGI on the
// sphere. When params carry no terrain fields but DO carry a seed, the
// terrain is derived from that seed at render time (the Nov 30 migration
// — house planets + user-created planets connect to the new seed from
// their EXISTING seed). Only a world with no seed at all renders the
// legacy fixed-offset terrain with no features: unseeded worlds never
// silently re-roll.
//
// Seeded biomes (Merlin, 2026-11-30 — C, the full biome engine): when
// params carry the stamped biome field (biomes, see
// lib/world-engine/biome-seed.js), the climate zones tint the ground,
// vegetation tufts grow inside them, rivers run across the surface, and
// the seeded weather sets the clouds + storm cells. Same migration rule
// as the terrain: a seeded world without stamped biomes derives them
// from its seed at render time; a world with no seed grows no biomes.

import { makeOmegaBadge } from '../omega-brand.js';
import { buildWorldLife } from './life-render.js';
import { terrainSeedFromParams, generateTerrainSeed, LANDFORM_KINDS, STRUCTURE_KINDS } from './terrain-seed.js';
import { biomeSeedFromParams, generateBiomeSeed, BIOME_KINDS, BIOME_PALETTES } from './biome-seed.js';
// Terrain palettes + water support now live in the World Builder datasheet
// (lib/world-engine/datasheets/world.js) — the single source of truth.
import { TERRAIN_PALETTES as PALETTES, WATER_TERRAIN_TYPES } from './datasheets/world.js';
import { clampGraphics } from './graphics.js';

// Catalog wrap -> mirrored texture for the preview planet. TextureLoader
// needs a DOM image pipeline; in Node/tests it returns null and the
// vertex-colour planet renders exactly as before.
function previewWrap(THREE, path, repeat) {
  if (typeof document === 'undefined' || !path) return null;
  try {
    const tex = new THREE.TextureLoader().load(path);
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  } catch { return null; }
}
const DEFAULT_PALETTE = PALETTES.alien;

// The legacy noise field — the exact constants every world rendered with
// before the seed grew terrain. Worlds without a seed still render with
// these, byte for byte.
const LEGACY_NOISE = {
  offsetX: 7.3, offsetY: 3.1, offsetZ: 5.7, freq: 2.2,
  weightLow: 0.6, weightMid: 0.28, weightHigh: 0.12,
  ridgeMix: 0.3, veinOffset: 40,
};

// --- tiny deterministic value-noise ---------------------------------------
function hash3(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(xf), v = s(yf), w = s(zf);
  let res = 0;
  // trilinear interpolation over the 8 lattice corners
  const c000 = hash3(xi, yi, zi), c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi), c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1), c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1), c111 = hash3(xi + 1, yi + 1, zi + 1);
  const x00 = c000 + u * (c100 - c000), x10 = c010 + u * (c110 - c010);
  const x01 = c001 + u * (c101 - c001), x11 = c011 + u * (c111 - c011);
  const y0 = x00 + v * (x10 - x00), y1 = x01 + v * (x11 - x01);
  res = y0 + w * (y1 - y0);
  return res; // 0..1
}
function fbm(x, y, z, w = [0.6, 0.28, 0.12]) {
  return noise3(x, y, z) * w[0] + noise3(x * 2.1, y * 2.1, z * 2.1) * w[1] + noise3(x * 4.3, y * 4.3, z * 4.3) * w[2];
}

function hexColor(THREE, hex) { return new THREE.Color(hex); }

// Deterministic 0..1 from an integer — no RNG state, so vegetation tuft
// placement is a pure function of (zone, index), same on every render.
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

// --- seeded terrain helpers -------------------------------------------------
// The displacement of the terrain at a unit direction n, for a noise
// field. The vertex loop and the feature placement share this one
// function, so a feature sits exactly on the surface it stands on.

function terrainDisplacement(n, noise, weights, roughness) {
  const h = fbm(
    n.x * noise.freq + noise.offsetX,
    n.y * noise.freq + noise.offsetY,
    n.z * noise.freq + noise.offsetZ,
    weights,
  );
  const ridged = 1 - Math.abs(2 * h - 1);
  return (h * (1 - noise.ridgeMix) + ridged * noise.ridgeMix) * roughness * 0.55;
}

function latLonToVec(lat, lon) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = (lon * Math.PI) / 180;
  return {
    x: Math.sin(phi) * Math.cos(theta),
    y: Math.cos(phi),
    z: Math.sin(phi) * Math.sin(theta),
  };
}

// Destination point from (lat, lon) along a bearing for an angular
// distance — the great-circle step a river follows.
function destPoint(latDeg, lonDeg, bearingDeg, distRad) {
  const lat1 = (latDeg * Math.PI) / 180;
  const lon1 = (lonDeg * Math.PI) / 180;
  const br = (bearingDeg * Math.PI) / 180;
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(distRad)
    + Math.cos(lat1) * Math.sin(distRad) * Math.cos(br),
  );
  const lon2 = lon1 + Math.atan2(
    Math.sin(br) * Math.sin(distRad) * Math.cos(lat1),
    Math.cos(distRad) - Math.sin(lat1) * Math.sin(lat2),
  );
  const lonDeg2 = ((lon2 * 180) / Math.PI + 540) % 360 - 180;
  return { lat: (lat2 * 180) / Math.PI, lon: lonDeg2 };
}

const ALL_FEATURE_KINDS = [...LANDFORM_KINDS, ...STRUCTURE_KINDS];

function isValidFeature(f) {
  return !!f && typeof f === 'object'
    && ALL_FEATURE_KINDS.includes(f.kind)
    && Number.isFinite(f.lat) && f.lat >= -90 && f.lat <= 90
    && Number.isFinite(f.lon) && f.lon >= -180 && f.lon <= 180
    && Number.isFinite(f.size) && f.size > 0;
}

// Build the seeded surface features as CGI meshes on the sphere.
// Every mesh is named `feature:<kind>:<i>` and carries
// userData.featureKind, so tests and probes can count them.
// Invalid entries are skipped — a bad feature never crashes the build.
function buildFeatureMeshes(THREE, features, ctx) {
  const { noise, weights, roughness, radius, seaLevel, palette } = ctx;
  const stdMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.05, ...extra });
  const group = new THREE.Group();
  group.name = 'surface-features';
  const up = new THREE.Vector3(0, 1, 0);
  const fwd = new THREE.Vector3(0, 0, 1);
  const tag = (mesh, kind, i) => {
    mesh.name = `feature:${kind}:${i}`;
    mesh.userData.featureKind = kind;
    return mesh;
  };
  const alignUp = (mesh, n) => {
    mesh.quaternion.setFromUnitVectors(up, new THREE.Vector3(n.x, n.y, n.z));
  };
  const alignFlat = (mesh, n) => {
    mesh.quaternion.setFromUnitVectors(fwd, new THREE.Vector3(n.x, n.y, n.z));
  };
  const surfacePoint = (n) => {
    const r = radius + terrainDisplacement(n, noise, weights, roughness);
    return { point: new THREE.Vector3(n.x * r, n.y * r, n.z * r), r };
  };
  const tangent = (n) => {
    const nv = new THREE.Vector3(n.x, n.y, n.z);
    const ref = Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    return new THREE.Vector3().crossVectors(nv, ref).normalize();
  };

  features.forEach((f, i) => {
    if (!isValidFeature(f)) return;
    const n = latLonToVec(f.lat, f.lon);
    const { point, r } = surfacePoint(n);
    const spin = ((Number.isFinite(f.rotation) ? f.rotation : 0) * Math.PI) / 180;
    const at = (offsetR) => new THREE.Vector3(n.x * (r + offsetR), n.y * (r + offsetR), n.z * (r + offsetR));
    switch (f.kind) {
      case 'crater-field': {
        const rim = tag(new THREE.Mesh(
          new THREE.TorusGeometry(f.size, f.size * 0.12, 8, 32),
          stdMat(0x2a2a33),
        ), f.kind, i);
        rim.position.copy(at(0.02));
        alignFlat(rim, n);
        const bowl = tag(new THREE.Mesh(
          new THREE.CircleGeometry(f.size * 0.85, 32),
          stdMat(0x1c1c26),
        ), f.kind, i);
        bowl.position.copy(at(0.015));
        alignFlat(bowl, n);
        group.add(rim, bowl);
        break;
      }
      case 'lake': {
        // Lakes sit on the water line when the basin is below sea level,
        // so the ocean sphere never swallows them.
        const lakeR = seaLevel !== null ? Math.max(r, seaLevel + 0.015) : r;
        const disc = tag(new THREE.Mesh(
          new THREE.CircleGeometry(f.size, 32),
          new THREE.MeshStandardMaterial({ color: 0x1a6fa8, transparent: true, opacity: 0.92, roughness: 0.15, metalness: 0.35 }),
        ), f.kind, i);
        disc.position.set(n.x * (lakeR + 0.012), n.y * (lakeR + 0.012), n.z * (lakeR + 0.012));
        alignFlat(disc, n);
        disc.rotateZ(spin);
        group.add(disc);
        break;
      }
      case 'canyon': {
        const cut = tag(new THREE.Mesh(
          new THREE.BoxGeometry(f.size, 0.02, f.size * 0.18),
          stdMat(0x1a1a22),
        ), f.kind, i);
        cut.position.copy(at(0.02));
        alignUp(cut, n);
        cut.rotateY(spin);
        group.add(cut);
        break;
      }
      case 'dune-sea': {
        const dune = tag(new THREE.Mesh(
          new THREE.SphereGeometry(f.size, 20, 12),
          stdMat(0xd9b380),
        ), f.kind, i);
        dune.scale.set(1, 0.28, 0.7);
        dune.position.copy(at(0.02));
        alignUp(dune, n);
        dune.rotateY(spin);
        group.add(dune);
        break;
      }
      case 'mountain-range': {
        const t = tangent(n);
        const heights = [0.9, 1.35, 1.0];
        const offsets = [-0.95, 0, 0.95];
        heights.forEach((hMul, j) => {
          const h = f.size * hMul;
          const peak = tag(new THREE.Mesh(
            new THREE.ConeGeometry(f.size * 0.32, h, 10),
            stdMat(palette[2]),
          ), f.kind, i);
          const base = at(0.02).addScaledVector(t, offsets[j] * f.size);
          peak.position.copy(base).addScaledVector(new THREE.Vector3(n.x, n.y, n.z), h / 2 - 0.02);
          alignUp(peak, n);
          group.add(peak);
        });
        break;
      }
      case 'ruin': {
        const t = tangent(n);
        const b = new THREE.Vector3().crossVectors(new THREE.Vector3(n.x, n.y, n.z), t).normalize();
        const heights = [1.4, 0.9, 1.7];
        const spots = [
          [0, 0], [0.55, 0.3], [-0.5, 0.45],
        ];
        heights.forEach((hMul, j) => {
          const h = f.size * hMul;
          const col = tag(new THREE.Mesh(
            new THREE.BoxGeometry(f.size * 0.3, h, f.size * 0.3),
            stdMat(0x9a938a),
          ), f.kind, i);
          const base = at(0.02)
            .addScaledVector(t, spots[j][0] * f.size)
            .addScaledVector(b, spots[j][1] * f.size);
          col.position.copy(base).addScaledVector(new THREE.Vector3(n.x, n.y, n.z), h / 2);
          alignUp(col, n);
          group.add(col);
        });
        break;
      }
      case 'outpost': {
        const hut = tag(new THREE.Mesh(
          new THREE.BoxGeometry(f.size * 1.3, f.size * 0.7, f.size * 0.9),
          stdMat(0x6b7c93),
        ), f.kind, i);
        hut.position.copy(at(0.02)).addScaledVector(new THREE.Vector3(n.x, n.y, n.z), f.size * 0.35);
        alignUp(hut, n);
        hut.rotateY(spin);
        const dome = tag(new THREE.Mesh(
          new THREE.SphereGeometry(f.size * 0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0x8a97a8, roughness: 0.6, metalness: 0.2, emissive: 0x332200, emissiveIntensity: 0.4 }),
        ), f.kind, i);
        dome.position.copy(at(0.02)).addScaledVector(new THREE.Vector3(n.x, n.y, n.z), f.size * 0.7);
        alignUp(dome, n);
        group.add(hut, dome);
        break;
      }
      case 'monolith': {
        const stone = tag(new THREE.Mesh(
          new THREE.BoxGeometry(f.size * 0.25, f.size * 2.2, f.size * 0.25),
          new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.4, metalness: 0.6, emissive: 0x0e7490, emissiveIntensity: 0.25 }),
        ), f.kind, i);
        stone.position.copy(at(0.02)).addScaledVector(new THREE.Vector3(n.x, n.y, n.z), f.size * 1.1);
        alignUp(stone, n);
        stone.rotateY(spin);
        group.add(stone);
        break;
      }
      default:
        break;
    }
  });
  return group;
}

// --- seeded biome helpers ---------------------------------------------------
// A zone's weight at a surface direction: 1 inside the zone's heart,
// fading smoothly to 0 at its rim. Zones never draw a line — two zones
// overlapping blend their ground colors by weight, the same soft-border
// idea lib/planets/landscape.js uses for the hub realms.

function zoneWeight(n, center, radiusRad) {
  const cos = Math.max(-1, Math.min(1, n.x * center.x + n.y * center.y + n.z * center.z));
  const theta = Math.acos(cos);
  const inner = radiusRad * 0.35;
  const outer = radiusRad;
  if (theta <= inner) return 1;
  if (theta >= outer) return 0;
  const t = (theta - inner) / (outer - inner);
  return 1 - t * t * (3 - 2 * t);
}

function isValidZone(z) {
  return !!z && typeof z === 'object'
    && BIOME_KINDS.includes(z.kind)
    && Number.isFinite(z.lat) && z.lat >= -90 && z.lat <= 90
    && Number.isFinite(z.lon) && z.lon >= -180 && z.lon <= 180
    && Number.isFinite(z.radiusDeg) && z.radiusDeg >= 10 && z.radiusDeg <= 90
    && Number.isFinite(z.density) && z.density >= 0 && z.density <= 1;
}

function isValidRiver(r) {
  return !!r && typeof r === 'object'
    && Number.isFinite(r.lat) && r.lat >= -90 && r.lat <= 90
    && Number.isFinite(r.lon) && r.lon >= -180 && r.lon <= 180
    && Number.isFinite(r.heading) && r.heading >= 0 && r.heading <= 360
    && Number.isFinite(r.length) && r.length > 0 && r.length <= 2
    && Number.isFinite(r.width) && r.width > 0 && r.width <= 0.2;
}

function isValidStormCell(c) {
  return !!c && typeof c === 'object'
    && Number.isFinite(c.lat) && Number.isFinite(c.lon)
    && Number.isFinite(c.radiusDeg) && c.radiusDeg >= 5 && c.radiusDeg <= 60
    && Number.isFinite(c.intensity) && c.intensity >= 0 && c.intensity <= 1;
}

// Build the seeded biomes as CGI on the sphere: vegetation tufts inside
// each zone, rivers as tubes along great-circle arcs, storm cells as dark
// discs hanging over the weather. Every mesh is named (`biome:<kind>:<n>`,
// `river:<i>`, `storm:<i>`) and carries its kind on userData, so tests
// and probes can count them. Invalid entries are skipped — a bad zone
// never crashes the build.
function buildBiomeMeshes(THREE, biomes, ctx) {
  const { noise, weights, roughness, radius } = ctx;
  const group = new THREE.Group();
  group.name = 'biomes';
  const up = new THREE.Vector3(0, 1, 0);
  const fwd = new THREE.Vector3(0, 0, 1);
  const zones = (biomes.zones || []).filter(isValidZone);
  const rivers = (biomes.rivers || []).filter(isValidRiver);
  const stormCells = (biomes.weather && Array.isArray(biomes.weather.stormCells)
    ? biomes.weather.stormCells : []).filter(isValidStormCell);
  const surfacePoint = (n) => {
    const r = radius + terrainDisplacement(n, noise, weights, roughness);
    return { point: new THREE.Vector3(n.x * r, n.y * r, n.z * r), r };
  };
  const alignUp = (mesh, n) => {
    mesh.quaternion.setFromUnitVectors(up, new THREE.Vector3(n.x, n.y, n.z));
  };
  const alignFlat = (mesh, n) => {
    mesh.quaternion.setFromUnitVectors(fwd, new THREE.Vector3(n.x, n.y, n.z));
  };

  // Vegetation tufts — small cones in the zone's vegetation color,
  // scattered deterministically inside the zone (hash01, no RNG state).
  let tuftIndex = 0;
  zones.forEach((zone, zi) => {
    const palette = BIOME_PALETTES[zone.kind];
    const mat = new THREE.MeshStandardMaterial({ color: palette.vegetation, roughness: 0.8, metalness: 0.05 });
    const count = 3 + Math.round(zone.density * 5); // 3..8
    for (let i = 0; i < count; i++) {
      const lat = Math.max(-85, Math.min(85,
        zone.lat + (hash01(zi * 977 + i * 131 + 1) - 0.5) * zone.radiusDeg * 1.1));
      const lon = zone.lon + (hash01(zi * 977 + i * 131 + 2) - 0.5) * zone.radiusDeg * 1.4;
      const n = latLonToVec(lat, lon);
      const { r } = surfacePoint(n);
      const h = 0.04 + hash01(zi * 977 + i * 131 + 3) * 0.05;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.022, h, 6), mat);
      tuft.name = `biome:${zone.kind}:${tuftIndex}`;
      tuft.userData.biomeKind = zone.kind;
      tuft.userData.biomeZone = zi;
      tuft.position.set(n.x * (r + 0.01), n.y * (r + 0.01), n.z * (r + 0.01));
      tuft.position.addScaledVector(new THREE.Vector3(n.x, n.y, n.z), h / 2);
      alignUp(tuft, n);
      group.add(tuft);
      tuftIndex++;
    }
  });

  // Rivers — one tube per river, following a great-circle arc from its
  // start point along its heading, hugging the displaced surface.
  rivers.forEach((river, i) => {
    const water = (zones.length > 0
      && BIOME_PALETTES[zones[i % zones.length].kind]
      ? BIOME_PALETTES[zones[i % zones.length].kind].water : '#1a6fa8');
    const points = [];
    const steps = 12;
    for (let k = 0; k <= steps; k++) {
      const d = river.length * (k / steps);
      const ll = destPoint(river.lat, river.lon, river.heading, d);
      const n = latLonToVec(ll.lat, ll.lon);
      const { r } = surfacePoint(n);
      points.push(new THREE.Vector3(n.x * (r + 0.012), n.y * (r + 0.012), n.z * (r + 0.012)));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, river.width, 6, false),
      new THREE.MeshStandardMaterial({
        color: water, transparent: true, opacity: 0.9,
        roughness: 0.15, metalness: 0.35,
      }),
    );
    tube.name = `river:${i}`;
    tube.userData.river = i;
    group.add(tube);
  });

  // Storm cells — dark discs floating just above the surface, sized by
  // the cell's radius, darkened by its intensity.
  stormCells.forEach((cell, i) => {
    const n = latLonToVec(cell.lat, cell.lon);
    const { r } = surfacePoint(n);
    const size = (cell.radiusDeg * Math.PI / 180) * radius * 0.9;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(size, 24),
      new THREE.MeshBasicMaterial({
        color: 0x14141f, transparent: true,
        opacity: 0.25 + cell.intensity * 0.35, depthWrite: false,
      }),
    );
    disc.name = `storm:${i}`;
    disc.userData.storm = i;
    disc.position.set(n.x * (r + 0.06), n.y * (r + 0.06), n.z * (r + 0.06));
    alignFlat(disc, n);
    group.add(disc);
  });

  return group;
}

// Cloud count + opacity follow the seeded weather — a clear world has
// thin scattered cloud, a storm world is heavy with it. Legacy worlds
// (no biomes) keep the old 60 blobs at 0.65.
const CLOUD_COUNT = { clear: 18, fog: 45, rain: 60, snow: 55, storm: 90, ash: 50 };
const CLOUD_OPACITY = { clear: 0.4, fog: 0.7, rain: 0.65, snow: 0.6, storm: 0.8, ash: 0.55 };

export function buildWorld(THREE, params = {}) {
  const p = params || {};
  const terrainType = PALETTES[p.terrainType] ? p.terrainType : 'alien';
  const roughness = Math.min(1, Math.max(0.05, Number(p.terrainRoughness) || 0.5));
  const palette = PALETTES[terrainType] || DEFAULT_PALETTE;
  const sun = new THREE.Color(p.sunColor || '#c084fc');
  const atmoDensity = Math.min(1, Math.max(0, Number(p.atmosphereDensity) ?? 0.5));

  // Seeded terrain + biomes: stamped fields win; a seeded world without
  // them derives them from its EXISTING seed at render time (the Nov 30
  // migration — house planets + user-created planets); a world with no
  // seed at all renders the legacy fixed-offset terrain with no features
  // and no biomes, exactly as it always has.
  const seed = typeof p.seed === 'string' && p.seed.trim() ? p.seed : null;
  const stampedTerrain = terrainSeedFromParams(p);
  const derivedTerrain = !stampedTerrain && seed ? generateTerrainSeed(seed) : null;
  const terrainSeed = stampedTerrain || derivedTerrain;
  const stampedBiomes = biomeSeedFromParams(p);
  const derivedBiomes = !stampedBiomes && seed ? generateBiomeSeed(seed) : null;
  const biomeSeed = stampedBiomes || derivedBiomes;
  const noise = terrainSeed ? terrainSeed.noise : LEGACY_NOISE;
  const weights = [noise.weightLow, noise.weightMid, noise.weightHigh];

  // Biome zone colors, precomputed once for the vertex loop.
  const zoneColors = biomeSeed
    ? biomeSeed.zones.filter(isValidZone).map((z) => ({
      kind: z.kind,
      center: latLonToVec(z.lat, z.lon),
      radiusRad: (z.radiusDeg * Math.PI) / 180,
      density: z.density,
      ground: hexColor(THREE, BIOME_PALETTES[z.kind].ground),
      vegetation: hexColor(THREE, BIOME_PALETTES[z.kind].vegetation),
    }))
    : [];

  const radius = 2;
  const group = new THREE.Group();

  // --- terrain sphere with displaced vertices + vertex colors ---
  const geo = new THREE.IcosahedronGeometry(radius, 24);
  const posAttr = geo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cLow = hexColor(THREE, palette[0]);
  const cMid = hexColor(THREE, palette[1]);
  const cHigh = hexColor(THREE, palette[2]);
  const cAccent = hexColor(THREE, palette[3]);
  const tmp = new THREE.Color();
  const blend = new THREE.Color();
  const v = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const n = v.clone().normalize();
    // ridged fbm for mountains/mesas feel — the field the seed grows.
    const displacement = terrainDisplacement(n, noise, weights, roughness);
    v.copy(n).multiplyScalar(radius + displacement);
    posAttr.setXYZ(i, v.x, v.y, v.z);

    // color by elevation + accent veins
    const e = displacement / (roughness * 0.55 + 1e-6); // 0..~1
    if (e < 0.45) tmp.copy(cLow).lerp(cMid, e / 0.45);
    else tmp.copy(cMid).lerp(cHigh, (e - 0.45) / 0.55);
    // teal/glow accent in the low basins
    const vein = noise3(n.x * 6 + noise.veinOffset, n.y * 6, n.z * 6);
    if (e < 0.3 && vein > 0.62) tmp.lerp(cAccent, 0.65);
    // biome zones tint the ground — overlapping zones blend by weight,
    // so there is never a hard line between two climates. Vegetation
    // reads in the mid-elevation band inside dense zones.
    if (zoneColors.length > 0) {
      let wSum = 0;
      let vegW = 0;
      blend.setRGB(0, 0, 0);
      const vegBlend = new THREE.Color(0, 0, 0);
      for (const z of zoneColors) {
        const w = zoneWeight(n, z.center, z.radiusRad);
        if (w <= 0) continue;
        wSum += w;
        vegW += w * z.density;
        blend.r += z.ground.r * w;
        blend.g += z.ground.g * w;
        blend.b += z.ground.b * w;
        vegBlend.r += z.vegetation.r * w;
        vegBlend.g += z.vegetation.g * w;
        vegBlend.b += z.vegetation.b * w;
      }
      if (wSum > 0) {
        blend.multiplyScalar(1 / wSum);
        vegBlend.multiplyScalar(1 / wSum);
        const groundMix = Math.min(1, wSum) * 0.8;
        tmp.lerp(blend, groundMix);
        if (e >= 0.25 && e <= 0.75) {
          tmp.lerp(vegBlend, Math.min(1, vegW) * 0.45 * groundMix);
        }
      }
    }
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const gfx = clampGraphics(p);
  const terrain = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map: previewWrap(THREE, gfx.wraps.terrain, 6) || undefined,
      vertexColors: true, roughness: 0.85, metalness: 0.15,
    })
  );
  group.add(terrain);

  // --- ocean: a water sphere at sea level ---
  // Sea level derived from roughness — low basins become ocean.
  // Only for terrain types that support water (ocean, plains, alien).
  const waterTypes = WATER_TERRAIN_TYPES;
  const seaLevel = gfx.waterLevel > 0.02 ? radius + roughness * 0.04 + gfx.waterLevel * roughness * 0.14 : null;
  if (seaLevel !== null) {
    const water = new THREE.Mesh(
      new THREE.SphereGeometry(seaLevel, 48, 32),
      new THREE.MeshStandardMaterial({
        map: previewWrap(THREE, gfx.wraps.water, 4) || undefined,
        color: 0x9fd4ff,
        transparent: true,
        opacity: 0.82,
        roughness: 0.15,
        metalness: 0.35,
      })
    );
    group.add(water);
  }

  // --- clouds: procedural canvas-textured layer ---
  // (client-only: document is unavailable in Node/test contexts)
  // Cloud count + opacity follow the seeded weather when biomes are
  // present; legacy worlds keep the old 60 blobs at 0.65.
  const weatherType = biomeSeed ? biomeSeed.weather.type : null;
  const cloudCount = weatherType ? (CLOUD_COUNT[weatherType] ?? 60) : 60;
  const cloudOpacity = weatherType ? (CLOUD_OPACITY[weatherType] ?? 0.65) : 0.65;
  if (typeof document !== 'undefined') {
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = 256; cloudCanvas.height = 128;
    const cctx = cloudCanvas.getContext('2d');
    cctx.clearRect(0, 0, 256, 128);
    // Seeded cloud blobs (deterministic from terrain type)
    let cseed = 0;
    for (const ch of terrainType) cseed += ch.charCodeAt(0);
    const crand = (() => { let s = cseed; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let i = 0; i < cloudCount; i++) {
      const x = crand() * 256, y = crand() * 128;
      const r = 8 + crand() * 22;
      const grad = cctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(255,255,255,0.55)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      cctx.fillStyle = grad;
      cctx.beginPath(); cctx.arc(x, y, r, 0, 6.29); cctx.fill();
    }
    const cloudTex = new THREE.CanvasTexture(cloudCanvas);
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.06, 32, 24),
      new THREE.MeshStandardMaterial({
        map: cloudTex, transparent: true, opacity: cloudOpacity,
        depthWrite: false,
      })
    );
    clouds.userData.cloudSpin = true;
    group.add(clouds);
  }

  // --- faint wireframe overlay keeps the "forge schematic" feel ---
  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(radius * 1.002, 8),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.10 })
  );
  group.add(wire);

  // --- atmosphere shell, tinted by the sun color ---
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.18, 32, 32),
    new THREE.MeshBasicMaterial({
      color: sun, transparent: true,
      opacity: 0.06 + atmoDensity * 0.16,
      side: THREE.BackSide, depthWrite: false,
    })
  );
  group.add(atmo);

  // --- key light tinted by the sun so the palette reads correctly ---
  const key = new THREE.DirectionalLight(sun, 2.2);
  key.position.set(4, 3, 2);
  group.add(key);
  group.add(new THREE.AmbientLight(0xffffff, Math.max(0.5, gfx.lightIntensity * 0.55)));
  // Sky shell wearing the chosen sky wrap (preview backdrop).
  const skyTex = previewWrap(THREE, gfx.wraps.sky, 2);
  if (skyTex) {
    const skyShell = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 3.4, 32, 20),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, transparent: true, opacity: 0.5, depthWrite: false })
    );
    skyShell.name = 'preview-sky';
    group.add(skyShell);
  }

  // --- golden Ω floating brand stamp ---
  const badge = makeOmegaBadge(THREE, 0.7);
  badge.position.set(0, radius + 1.35, 0);
  group.add(badge);

  // --- LIFE: the seed-grown flora + fauna layer ---
  // Automatic — every seeded world grows its ecosystem from its seed.
  // The life group animates itself via userData.update.
  const lifeGroup = buildWorldLife(THREE, p, radius);
  group.add(lifeGroup);

  // --- SURFACE FEATURES: the seed's named landforms + structures ---
  // Stamped fields win; a seeded world without them derives them from
  // its seed (the migration); an unseeded world gets none. Invalid
  // entries are skipped inside the builder.
  const featureList = terrainSeed ? terrainSeed.features : [];
  const validFeatures = featureList.filter(isValidFeature);
  if (validFeatures.length > 0) {
    const featuresGroup = buildFeatureMeshes(THREE, validFeatures, {
      noise, weights, roughness, radius, seaLevel,
      palette: [palette[0], palette[1], palette[2], palette[3]],
    });
    group.add(featuresGroup);
  }
  group.userData.featureCount = validFeatures.length;

  // --- BIOMES: the seed's climate zones, rivers + storm cells ---
  // Same rule as the features: stamped biomes win, a seeded world
  // without them derives them from its seed, an unseeded world gets
  // none. Invalid entries are skipped inside the builder.
  const validZones = biomeSeed ? biomeSeed.zones.filter(isValidZone) : [];
  const validRivers = biomeSeed ? biomeSeed.rivers.filter(isValidRiver) : [];
  const validStorms = biomeSeed && biomeSeed.weather && Array.isArray(biomeSeed.weather.stormCells)
    ? biomeSeed.weather.stormCells.filter(isValidStormCell) : [];
  if (biomeSeed && (validZones.length > 0 || validRivers.length > 0 || validStorms.length > 0)) {
    const biomesGroup = buildBiomeMeshes(THREE, biomeSeed, {
      noise, weights, roughness, radius, seaLevel,
      palette: [palette[0], palette[1], palette[2], palette[3]],
    });
    group.add(biomesGroup);
  }
  group.userData.biomeCount = validZones.length;
  group.userData.biomeKinds = validZones.map((z) => z.kind);
  group.userData.riverCount = validRivers.length;
  group.userData.stormCount = validStorms.length;
  group.userData.weatherType = weatherType;

  group.userData.update = (dt, t) => {
    group.rotation.y += dt * 0.05; // slow planetary spin
    badge.rotation.y = -group.rotation.y; // stamp stays facing forward
    // Clouds drift slightly faster than the surface
    group.traverse((o) => {
      if (o.userData.cloudSpin) o.rotation.y += dt * 0.02;
    });
    if (typeof lifeGroup.userData.update === 'function') {
      lifeGroup.userData.update(dt, t);
    }
  };
  return group;
}
