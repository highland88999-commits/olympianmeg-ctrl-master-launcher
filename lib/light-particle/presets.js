// lib/light-particle/presets.js — named presets for the Light Particle
// Engine. Pure data + math, no DOM: a preset captures the EXACT
// parameters of a look (shape, particle count, colour, motion, camera)
// so tapping a gallery card, opening a share link, or pasting a preset
// code all reproduce the same formation. Thumbnails are procedural:
// deterministic points from the same shape math the canvas draws, so a
// card never needs an image file and never lies about the shape.
//
// The three built-ins are Merlin's footage products (Dec 20): the neon
// particle wave as a torus, the same wave as a ribbon, and the golden
// particle sphere.

export const PRESET_VERSION = 1;
export const PRESET_CODE_PREFIX = "LPE1.";
export const SHAPES = Object.freeze(["torus", "ribbon", "sphere", "emitter"]);
export const EMITTER_TYPES = Object.freeze(["point", "fountain", "ring", "vortex"]);
export const FIELD_KINDS = Object.freeze(["well", "repulsor", "turbulence", "wind", "none"]);

export const LIMITS = Object.freeze({
  count: [50, 4000],
  rate: [0, 800],
  speed: [40, 600],
  life: [0.5, 6],
  waveAmp: [0, 0.6],
  waveFreq: [0.5, 12],
  spin: [-2, 2],
  yaw: [-180, 180],
  pitch: [-85, 85],
  zoom: [0.4, 2.5],
});

function clamp(value, [lo, hi], fallback) {
  const v = Number(value);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(hi, Math.max(lo, v));
}
function clampInt(value, range, fallback) {
  return Math.round(clamp(value, range, fallback));
}
function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback;
}
function cleanName(name, fallback = "Untitled preset") {
  const s = String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 48);
  return s || fallback;
}
function cleanId(id, name) {
  const s = String(id ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  if (s) return s;
  return cleanName(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "preset";
}

/**
 * Normalize any object into a valid preset, or null when it is not
 * recognizably a preset at all. Numbers are clamped to the same ranges
 * the page sliders use, so a hand-edited code can never push the
 * engine outside what the controls themselves allow.
 */
export function sanitizePreset(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const color = input.color && typeof input.color === "object" ? input.color : {};
  const motion = input.motion && typeof input.motion === "object" ? input.motion : {};
  const camera = input.camera && typeof input.camera === "object" ? input.camera : {};
  const name = cleanName(input.name);
  const hueRaw = Number(color.hue);
  return {
    v: PRESET_VERSION,
    id: cleanId(input.id, name),
    name,
    shape: pick(input.shape, SHAPES, "emitter"),
    count: clampInt(input.count, LIMITS.count, 1600),
    color: {
      mode: typeof color.mode === "string" && color.mode ? color.mode.slice(0, 24) : "custom",
      hue: Number.isFinite(hueRaw) ? ((Math.round(hueRaw) % 360) + 360) % 360 : 190,
      saturation: clampInt(color.saturation, [0, 100], 95),
      lightness: clampInt(color.lightness, [10, 90], 60),
      spread: clampInt(color.spread, [0, 180], 60),
    },
    motion: {
      emitterType: pick(motion.emitterType, EMITTER_TYPES, "fountain"),
      fieldKind: pick(motion.fieldKind, FIELD_KINDS, "well"),
      rate: clampInt(motion.rate, LIMITS.rate, 220),
      speed: clampInt(motion.speed, LIMITS.speed, 260),
      life: Math.round(clamp(motion.life, LIMITS.life, 2.2) * 100) / 100,
      seed: clampInt(motion.seed, [0, 999999999], 1337),
      waveAmp: Math.round(clamp(motion.waveAmp, LIMITS.waveAmp, 0.18) * 1000) / 1000,
      waveFreq: Math.round(clamp(motion.waveFreq, LIMITS.waveFreq, 4) * 100) / 100,
      spin: Math.round(clamp(motion.spin, LIMITS.spin, 0.35) * 1000) / 1000,
    },
    camera: {
      yaw: Math.round(clamp(camera.yaw, LIMITS.yaw, 0) * 10) / 10,
      pitch: Math.round(clamp(camera.pitch, LIMITS.pitch, 18) * 10) / 10,
      zoom: Math.round(clamp(camera.zoom, LIMITS.zoom, 1) * 100) / 100,
    },
  };
}

/** Built-in gallery — Merlin's footage looks, exact parameters. */
export const BUILTIN_PRESETS = Object.freeze([
  sanitizePreset({
    id: "neon-wave-torus",
    name: "Neon Wave Torus",
    shape: "torus",
    count: 2400,
    color: { mode: "custom", hue: 188, saturation: 100, lightness: 62, spread: 110 },
    motion: { emitterType: "ring", fieldKind: "turbulence", rate: 320, speed: 300, life: 3.2, seed: 20261220, waveAmp: 0.22, waveFreq: 5, spin: 0.45 },
    camera: { yaw: -24, pitch: 26, zoom: 1.05 },
  }),
  sanitizePreset({
    id: "neon-wave-ribbon",
    name: "Neon Wave Ribbon",
    shape: "ribbon",
    count: 2200,
    color: { mode: "custom", hue: 282, saturation: 100, lightness: 64, spread: 130 },
    motion: { emitterType: "vortex", fieldKind: "turbulence", rate: 300, speed: 280, life: 3.6, seed: 20261221, waveAmp: 0.34, waveFreq: 3.5, spin: 0.3 },
    camera: { yaw: 18, pitch: 14, zoom: 1.1 },
  }),
  sanitizePreset({
    id: "golden-particle-sphere",
    name: "Golden Particle Sphere",
    shape: "sphere",
    count: 2600,
    color: { mode: "gold", hue: 45, saturation: 95, lightness: 58, spread: 28 },
    motion: { emitterType: "point", fieldKind: "well", rate: 260, speed: 220, life: 4.2, seed: 20261222, waveAmp: 0.06, waveFreq: 2, spin: 0.22 },
    camera: { yaw: 0, pitch: 12, zoom: 1 },
  }),
]);

export function builtinPresetById(id) {
  return BUILTIN_PRESETS.find((p) => p.id === id) || null;
}

/** Sanitize a saved-presets list from storage; drops junk, caps length. */
export function sanitizePresetList(input, cap = 24) {
  if (!Array.isArray(input)) return [];
  const out = [];
  const seen = new Set();
  for (const item of input) {
    const p = sanitizePreset(item);
    if (!p || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length >= cap) break;
  }
  return out;
}

/** Insert/replace a preset in a saved list (same id replaces). */
export function upsertPreset(list, preset) {
  const clean = sanitizePreset(preset);
  if (!clean) return sanitizePresetList(list);
  return sanitizePresetList([clean, ...sanitizePresetList(list).filter((p) => p.id !== clean.id)]);
}

// --- share code: LPE1.<base64url(JSON)> ---------------------------------
// Manual base64url over UTF-8 bytes so the same code works in the
// browser, in Node tests, and pasted through chat (no +/= to mangle).

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function encodePresetCode(preset) {
  const clean = sanitizePreset(preset);
  if (!clean) return "";
  const bytes = new TextEncoder().encode(JSON.stringify(clean));
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64[a >> 2];
    out += B64[((a & 3) << 4) | (b >> 4)];
    if (i + 1 < bytes.length) out += B64[((b & 15) << 2) | (c >> 6)];
    if (i + 2 < bytes.length) out += B64[c & 63];
  }
  return PRESET_CODE_PREFIX + out;
}

export function decodePresetCode(code) {
  if (typeof code !== "string") return null;
  const trimmed = code.trim();
  // Accept a full share link pasted where a code was asked for.
  const fromLink = parsePresetFromSearch(trimmed);
  if (fromLink) return fromLink;
  const body = trimmed.startsWith(PRESET_CODE_PREFIX) ? trimmed.slice(PRESET_CODE_PREFIX.length) : trimmed;
  if (!body || /[^A-Za-z0-9\-_]/.test(body)) return null;
  const bytes = [];
  let acc = 0;
  let bits = 0;
  for (const ch of body) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 255);
    }
  }
  try {
    const parsed = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes)));
    if (!parsed || typeof parsed !== "object" || parsed.v !== PRESET_VERSION) return null;
    return sanitizePreset(parsed);
  } catch {
    return null;
  }
}

/** Share link that opens the engine with this exact preset loaded. */
export function presetShareUrl(origin, preset) {
  const code = encodePresetCode(preset);
  if (!code) return "";
  const base = String(origin || "").replace(/\/+$/, "");
  return `${base}/light-particle-engine?preset=${encodeURIComponent(code)}`;
}

/** Read a preset from a query string, full URL, or bare ?preset= value. */
export function parsePresetFromSearch(search) {
  if (typeof search !== "string" || !search) return null;
  let value = null;
  try {
    const qIndex = search.indexOf("?");
    const query = qIndex >= 0 ? search.slice(qIndex + 1) : search;
    value = new URLSearchParams(query).get("preset");
  } catch {
    value = null;
  }
  if (!value) return null;
  // decodePresetCode would recurse back here only for link-shaped
  // input; a bare code has no ?preset=, so this terminates.
  if (value.includes("preset=")) return null;
  const body = value.trim().startsWith(PRESET_CODE_PREFIX)
    ? value.trim().slice(PRESET_CODE_PREFIX.length)
    : value.trim();
  if (!body || /[^A-Za-z0-9\-_]/.test(body)) return null;
  const bytes = [];
  let acc = 0;
  let bits = 0;
  for (const ch of body) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 255);
    }
  }
  try {
    const parsed = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes)));
    if (!parsed || typeof parsed !== "object" || parsed.v !== PRESET_VERSION) return null;
    return sanitizePreset(parsed);
  } catch {
    return null;
  }
}

// --- shape math -----------------------------------------------------------
// Deterministic formation points in roughly [-1.2, 1.2]^3. The canvas
// projects these through the preset camera; thumbnails project a
// subsample the same way, so the card shows the real shape.

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Point i of `count` on a shape at time t (seconds).
 * motion: { waveAmp, waveFreq, spin } — wave rides the shape, spin
 * rotates it around Y. Returns { x, y, z, u } with u in 0..1 along
 * the shape (drives the colour sweep).
 */
export function shapePoint(shape, i, count, t = 0, motion = {}) {
  const n = Math.max(1, Math.floor(count) || 1);
  const idx = ((Math.floor(i) % n) + n) % n;
  const u = n === 1 ? 0 : idx / (n - 1);
  const waveAmp = Number(motion.waveAmp) || 0;
  const waveFreq = Number(motion.waveFreq) || 0;
  const spin = Number(motion.spin) || 0;
  let x = 0;
  let y = 0;
  let z = 0;

  if (shape === "sphere") {
    // Fibonacci sphere: even coverage, golden-angle spiral.
    const yy = 1 - u * 2;
    const r = Math.sqrt(Math.max(0, 1 - yy * yy));
    const theta = GOLDEN_ANGLE * idx;
    const pulse = 1 + waveAmp * Math.sin(t * 2 + yy * waveFreq * Math.PI);
    x = Math.cos(theta) * r * pulse;
    y = yy * pulse;
    z = Math.sin(theta) * r * pulse;
  } else if (shape === "torus") {
    // Ring of tube cross-sections; the wave swells the tube as it
    // travels around the ring — the neon wave torus from the footage.
    const around = u * Math.PI * 2;
    const tubeTurns = 24;
    const tube = (idx % tubeTurns) / tubeTurns * Math.PI * 2;
    const swell = 1 + waveAmp * 2.2 * Math.sin(around * waveFreq - t * 3);
    const ringR = 0.72;
    const tubeR = 0.26 * swell;
    x = (ringR + tubeR * Math.cos(tube)) * Math.cos(around);
    z = (ringR + tubeR * Math.cos(tube)) * Math.sin(around);
    y = tubeR * Math.sin(tube) + waveAmp * 0.5 * Math.sin(around * waveFreq - t * 3);
  } else if (shape === "ribbon") {
    // A flowing band: length sweeps left→right, width across, the
    // wave rolls along it and the band twists as it goes.
    const lanes = 18;
    const lane = (idx % lanes) / (lanes - 1) - 0.5;
    const along = u * 2 - 1;
    const phase = along * waveFreq * Math.PI - t * 2.6;
    const twist = along * Math.PI * 0.9 + t * 0.35;
    x = along * 1.05;
    y = Math.sin(phase) * waveAmp * 1.6 + Math.sin(twist) * lane * 0.55;
    z = Math.cos(phase * 0.7) * waveAmp + Math.cos(twist) * lane * 0.55;
  } else {
    // emitter: a seeded ring burst, the classic lab look.
    const a = GOLDEN_ANGLE * idx;
    const r = 0.25 + 0.75 * ((idx * 2654435761 % 1000) / 1000);
    x = Math.cos(a) * r;
    y = Math.sin(a) * r * 0.8;
    z = ((idx * 40503 % 1000) / 1000 - 0.5) * 0.6;
  }

  if (spin && t) {
    const a = spin * t;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const rx = x * cos + z * sin;
    const rz = -x * sin + z * cos;
    x = rx;
    z = rz;
  }
  return { x, y, z, u };
}

/** Rotate a point by camera yaw/pitch (degrees). Returns {x,y,z}. */
export function applyCamera(point, camera = {}) {
  const yaw = ((Number(camera.yaw) || 0) * Math.PI) / 180;
  const pitch = ((Number(camera.pitch) || 0) * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x1 = point.x * cy + point.z * sy;
  const z1 = -point.x * sy + point.z * cy;
  const y2 = point.y * cp - z1 * sp;
  const z2 = point.y * sp + z1 * cp;
  return { x: x1, y: y2, z: z2, u: point.u };
}

/**
 * Procedural thumbnail: `samples` projected points in a 0..100 box
 * (SVG-ready), each with its hue from the preset colour sweep.
 * Deterministic — same preset, same thumbnail, every visit.
 */
export function thumbnailPoints(preset, samples = 150) {
  const clean = sanitizePreset(preset);
  if (!clean) return [];
  const n = Math.min(400, Math.max(10, Math.floor(samples) || 150));
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = applyCamera(
      shapePoint(clean.shape, i, n, 0.9, clean.motion),
      clean.camera,
    );
    const scale = 38 * clean.camera.zoom;
    out.push({
      cx: Math.round((50 + p.x * scale) * 10) / 10,
      cy: Math.round((50 - p.y * scale) * 10) / 10,
      r: Math.round((1.1 + (p.z + 1) * 0.55) * 10) / 10,
      hue: ((clean.color.hue + (p.u - 0.5) * clean.color.spread) % 360 + 360) % 360,
      depth: Math.round(p.z * 1000) / 1000,
    });
  }
  // Far points first so near points paint over them.
  return out.sort((a, b) => a.depth - b.depth);
}
