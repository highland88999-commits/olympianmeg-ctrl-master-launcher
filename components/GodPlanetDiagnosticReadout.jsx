// components/GodPlanetDiagnosticReadout.jsx
// TEMPORARY DIAGNOSTIC — Merlin, Dec 9, 2026. The ring-3 god planets
// sit on the procedural fallback at distance and the video analysis
// cannot name WHICH gods' textures fail to resolve. This overlay
// shows the live answer on Merlin's phone (same pattern as the
// grapple tap-debug readout): how many of the 24 god-planet textures
// loaded, WHICH gods are null, whether each hull carries an
// emissiveMap, and each hull's live emissiveIntensity — plus the
// lookup keys (surface id, catalog id, texture URL) for the null
// gods, so the fix round sees exactly what mismatched.
// REMOVE BEFORE THE REAL FIX SHIPS — this is a diagnostic only,
// never a feature. Remove this file, its mount in HomeScene, the
// writes in GodOrbitRings, and lib/god-planets-diagnostic.js with it.
//
// Plain DOM overlay (never inside the Canvas): lime monospace text,
// top-left, pointer-events none so it never blocks a tap. It polls
// the module store twice a second and hides itself when the hub
// scene stops reporting (stale > 3 s, e.g. after diving to a planet).

'use client';

import { useEffect, useState } from 'react';
import { getGodPlanetsDiagnostic } from '@/lib/god-planets-diagnostic';
import { registeredGlowCount } from '@/lib/glow-distance';

const STALE_MS = 3000;

function fmtIntensity(v) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return v.toFixed(2);
}

function fmtBool(v) {
  if (v === null || v === undefined) return '?';
  return v ? 'Y' : 'N';
}

/** One compact line per god: texture, image, hull map, intensity,
 *  glow registration. Null gods get a second line with the lookup
 *  keys (surface / catalog id / URL) — the evidence the fix needs. */
function reportText(report) {
  const gods = report.gods || [];
  const loaded = gods.filter((g) => g.resolved).length;
  const nullGods = gods.filter((g) => !g.resolved);
  const lines = [];
  lines.push('GOD PLANETS — TEMP DIAGNOSTIC (remove before fix)');
  lines.push(`TEXTURES ${loaded}/${gods.length} LOADED`);
  lines.push(
    nullGods.length > 0
      ? `NULL (${nullGods.length}): ${nullGods.map((g) => g.god).join(', ')}`
      : 'NULL (0): none — all 24 resolved',
  );
  lines.push(`GLOW REGISTRY: ${registeredGlowCount()} mats`);
  for (const g of gods) {
    const img =
      g.resolved && g.imageWidth && g.imageHeight ? ` img:${g.imageWidth}x${g.imageHeight}` : '';
    lines.push(
      `${g.god} tex:${fmtBool(g.resolved)}${img} map:${fmtBool(g.hasEmissiveMap)} int:${fmtIntensity(g.emissiveIntensity)} reg:${fmtBool(g.glowRegistered)}`,
    );
    if (!g.resolved) {
      lines.push(`  key ${g.surface || '(no surface)'} / ${g.catalogId || '(no catalog id)'} / ${g.url || '(no url)'}`);
    }
  }
  return lines.join('\n');
}

export default function GodPlanetDiagnosticReadout() {
  const [report, setReport] = useState(() => getGodPlanetsDiagnostic());
  useEffect(() => {
    const id = setInterval(() => setReport(getGodPlanetsDiagnostic()), 500);
    return () => clearInterval(id);
  }, []);
  if (!report || !report.gods || report.gods.length === 0) return null;
  if (Date.now() - report.updatedAt > STALE_MS) return null;
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 8,
        left: 8,
        zIndex: 100000,
        pointerEvents: 'none',
        background: 'rgba(0,0,0,0.65)',
        color: '#00ff88',
        fontFamily: 'monospace',
        fontSize: 11,
        lineHeight: 1.4,
        padding: '6px 8px',
        borderRadius: 6,
        maxWidth: '94vw',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {reportText(report)}
    </div>
  );
}
