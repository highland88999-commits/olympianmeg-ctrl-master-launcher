// Merlin Dec 26 2026: no archway over god-planet portals;
// titles wrapped in one unified graphic with god glow that
// brightens with distance; spawn is the middle of the ring.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
import { APOLLO_SPAWN } from '../lib/god-realms/apollo.js';
import { godRealmPortalLayout, godRealmRingRadius } from '../lib/god-realms/portal-media.js';
import { godGlowT } from '../lib/god-realms/glow.js';

let n = 0;
const ok = (c, m) => { assert(c, m); n += 1; };

const src = readFileSync(new URL('../components/god-realms/GodRealmPage.jsx', import.meta.url), 'utf8');
ok(!src.includes('torusGeometry'), 'archway torus removed');
ok(!src.includes("frameMat('arch')"), 'arch material gone');
ok(src.includes("PORTAL_TITLE_WRAP = '/textures/god-planets/shared-portal-shimmer.jpg'"), 'unified title graphic');
ok(src.includes("destination-in"), 'graphic clipped into letters');
ok(src.includes('col % 2 === 1'), 'mirrored tiling in letters');
ok(src.includes('shadowColor = accent'), 'god accent glow behind title');
ok(src.includes('createRadialGradient') && src.includes("rgba(3,5,10,0)"), 'frameless feathered backing behind title words');
ok(!src.includes('strokeRect'), 'backing has no frame');
ok(src.includes("frameMat('title')") && src.includes('godGlowT(d)'), 'title brightness on distance law');
ok(src.includes("frameMat('titleHalo')"), 'title halo glow');
ok(src.includes('fog={false} toneMapped={false}'), 'title reads from distance (no fog dimming)');
// Spawn: middle of the arches/ring, every portal equidistant.
ok(APOLLO_SPAWN.x === 0 && APOLLO_SPAWN.z === 0, 'spawn at centre 0,0');
for (const god of ['ARES', 'APOLLO', 'ANNWN', 'HELL']) {
  const layout = godRealmPortalLayout(god);
  const r = godRealmRingRadius(layout.length);
  ok(layout.length > 0, `${god} portals`);
  for (const p of layout) {
    ok(Math.abs(Math.hypot(p.x - APOLLO_SPAWN.x, p.z - APOLLO_SPAWN.z) - r) < 1e-6, `${god} ${p.key} ring distance`);
    ok(Math.abs(Math.hypot(p.normal.x, p.normal.z) - 1) < 1e-6, 'normal unit');
    // Normal points back at spawn centre.
    ok(Math.abs(p.normal.x + p.x / r) < 1e-6 && Math.abs(p.normal.z + p.z / r) < 1e-6, 'portal faces spawn');
  }
}
ok(godGlowT(0) < godGlowT(250), 'glow rises with distance');
console.log(`god-portal-arch-title PASS ${n}`);
