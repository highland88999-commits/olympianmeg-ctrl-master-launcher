// lib/god-planets-diagnostic.js
// TEMPORARY DIAGNOSTIC — Merlin, Dec 9, 2026. The ring-3 god planets
// sit on the procedural fallback at distance: the themed graphics are
// not resolving at runtime for those gods, and static checks cannot
// name WHICH gods are null. This module is the store behind the
// temporary on-phone readout (components/GodPlanetDiagnosticReadout.jsx):
// it records, per god, the texture-resolution result (surface id,
// catalog id, texture URL, resolved or not, decoded image size) and
// the hull's live state (emissiveMap present or not, live
// emissiveIntensity, glow-registry membership), so the fix round can
// see exactly what mismatched. REMOVE ALL OF IT before the real fix
// ships — this is a diagnostic only, never a feature. The readout
// component, its mount in HomeScene, and the writes in GodOrbitRings
// go with it.
//
// Pure and node-safe: no three.js here, no React here. The report
// builder takes its lookups as arguments so node tests can stub them.

/** One god's diagnostic row. Texture fields are null until the
 *  texture report lands; hull fields are null until a hull samples. */
function emptyRow(god) {
  return {
    god,
    surface: null,
    catalogId: null,
    url: null,
    resolved: false,
    imageWidth: null,
    imageHeight: null,
    hasEmissiveMap: null,
    emissiveIntensity: null,
    glowRegistered: null,
  };
}

/**
 * Build the texture-resolution report for the 24 god planets.
 * `gods` is the GOD_BANDS list ({ god, color }); `textures` is the
 * { catalogId: Texture } map from useHubWrapTextures; the three
 * lookup fns are godPlanetSurface / hubWrapTextureId / texturePath
 * (passed in so node tests can stub them). A god resolves when its
 * catalog id is present in the map with a texture whose image
 * decoded (image width/height read when available).
 */
export function buildGodPlanetsTextureReport({ gods, textures, surfaceFor, catalogIdFor, pathFor }) {
  const rows = (gods || []).map((band) => {
    const god = band.god;
    const row = emptyRow(god);
    const surface = surfaceFor ? surfaceFor(god) : null;
    row.surface = surface;
    const catalogId = surface && catalogIdFor ? catalogIdFor(surface) : null;
    row.catalogId = catalogId;
    const url = catalogId && pathFor ? pathFor(catalogId) : null;
    row.url = url;
    const tex = catalogId && textures ? textures[catalogId] : null;
    row.resolved = !!tex;
    if (tex && tex.image) {
      row.imageWidth = Number.isFinite(tex.image.width) ? tex.image.width : null;
      row.imageHeight = Number.isFinite(tex.image.height) ? tex.image.height : null;
    }
    return row;
  });
  return {
    loaded: rows.filter((r) => r.resolved).length,
    total: rows.length,
    gods: rows,
  };
}

// ── module store ────────────────────────────────────────────────────
// One mutable report; the DOM readout polls it (no listeners — the
// R3F side writes, the DOM side reads on a timer). Shaped so a
// texture report and later hull samples merge by god without
// clobbering each other.

let _report = null;

function ensureReport() {
  if (!_report) _report = { updatedAt: 0, gods: [] };
  return _report;
}

function rowFor(report, god) {
  let row = report.gods.find((r) => r.god === god);
  if (!row) {
    row = emptyRow(god);
    report.gods.push(row);
  }
  return row;
}

/** Current report snapshot, or null before anything reported. */
export function getGodPlanetsDiagnostic() {
  return _report;
}

/** Write the texture-resolution report (from GodOrbitRings, once the
 *  textures map loads). Merges by god so hull samples written
 *  earlier are kept. */
export function setGodPlanetsDiagnosticTextureReport(textureReport) {
  if (!textureReport || !Array.isArray(textureReport.gods)) return;
  const report = ensureReport();
  for (const incoming of textureReport.gods) {
    const row = rowFor(report, incoming.god);
    row.surface = incoming.surface;
    row.catalogId = incoming.catalogId;
    row.url = incoming.url;
    row.resolved = incoming.resolved;
    row.imageWidth = incoming.imageWidth;
    row.imageHeight = incoming.imageHeight;
  }
  report.updatedAt = Date.now();
}

/** Merge one hull's live sample (from HubSatellite, twice a second).
 *  Creates the row when the texture report has not landed yet. */
export function updateGodPlanetsDiagnosticHullRow(god, fields) {
  if (!god || !fields) return;
  const report = ensureReport();
  const row = rowFor(report, god);
  if (fields.hasEmissiveMap !== undefined) row.hasEmissiveMap = fields.hasEmissiveMap;
  if (fields.emissiveIntensity !== undefined) row.emissiveIntensity = fields.emissiveIntensity;
  if (fields.glowRegistered !== undefined) row.glowRegistered = fields.glowRegistered;
  report.updatedAt = Date.now();
}

/** Clear the store (tests only — never call from a component). */
export function clearGodPlanetsDiagnostic() {
  _report = null;
}
