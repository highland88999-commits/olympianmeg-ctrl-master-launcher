// Shared platform graphic (Merlin Dec 28 2026): ALL
// /skyscraper platforms share one graphic — the Omega Arch
// platform wrap from the Omega repo graphics pulled in the
// Dec 28 footage batch. One cached texture load, mirrored
// every edge, emissive; portal bodies keep their own wraps.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  SHARED_PLATFORM_WRAP, SHARED_PLATFORM_REPEAT,
  SHARED_PLATFORM_EMISSIVE_INTENSITY,
  sharedPlatformTexture, sharedPlatformMaterial,
} from '../lib/skyscraper/shared-platform.js';
import { PLAZA_PORTALS } from '../lib/skyscraper/plaza-portals.js';

let n = 0;
const t = (name, cond) => { assert.ok(cond, name); n++; console.log('ok -', name); };

// The shared graphic is the Omega Arch platform wrap file.
t('shared wrap is the Omega platform graphic',
  SHARED_PLATFORM_WRAP === '/textures/hub-olympus-omega/omega-background.jpg');
t('omega portal platform is the shared graphic',
  PLAZA_PORTALS.omega.platformWrap === SHARED_PLATFORM_WRAP);

// Every plaza portal platform in the register is the shared file.
for (const [k, p] of Object.entries(PLAZA_PORTALS)) {
  if (k === 'descension') continue; // portal disc, no platform
  t(`${k} platform shares the Omega graphic`, p.platformWrap === SHARED_PLATFORM_WRAP);
}
// Bodies keep their own wraps (only platforms share).
t('saber hilts keep knurled wrap', /saber-body-knurled/.test(PLAZA_PORTALS.saber.wrap));
t('colosseum rings keep orbs wrap', /colosseum-orbs/.test(PLAZA_PORTALS.colosseum.wrap));
t('colosseum core keeps hero wrap', /colosseum-hero/.test(PLAZA_PORTALS.colosseum.coreWrap));
t('store statue keeps hero plate', /store\/hero-plate/.test(PLAZA_PORTALS.store.wrap));

// One load instance: mock THREE, count TextureLoader loads.
let loads = 0;
const loadedPaths = [];
class MockTextureLoader {
  load(path) {
    loads++; loadedPaths.push(path);
    return { repeat: { set(x, y) { this.x = x; this.y = y; } } };
  }
}
class MockMaterial { constructor(opts) { Object.assign(this, opts); } }
const THREE = {
  TextureLoader: MockTextureLoader,
  MeshStandardMaterial: MockMaterial,
  SRGBColorSpace: 'srgb',
  MirroredRepeatWrapping: 'mirrored',
};
const tex1 = sharedPlatformTexture(THREE);
const matFog = sharedPlatformMaterial(THREE);
const matNoFog = sharedPlatformMaterial(THREE, { fog: false });
const matAgain = sharedPlatformMaterial(THREE);
t('exactly one texture load for all platforms', loads === 1 && loadedPaths[0] === SHARED_PLATFORM_WRAP);
t('same texture instance everywhere', matFog.map === tex1 && matNoFog.map === tex1);
t('mirrored on every edge', tex1.wrapS === 'mirrored' && tex1.wrapT === 'mirrored');
t('repeat from the shared spec',
  tex1.repeat.x === SHARED_PLATFORM_REPEAT[0] && tex1.repeat.y === SHARED_PLATFORM_REPEAT[1]);
t('emissive with the same texture',
  matFog.emissiveMap === tex1 && matFog.emissiveIntensity === SHARED_PLATFORM_EMISSIVE_INTENSITY);
t('material cached per fog variant', matAgain === matFog && matNoFog !== matFog && matNoFog.fog === false);

// Exterior: plot slabs + tower discs + Anubis base + Colosseum
// base all draw the one shared material; no per-plot platform
// opt-in remains.
const ext = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
t('exterior builds the shared platform material once',
  (ext.match(/sharedPlatformMaterial\(THREE\)/g) || []).length === 1);
t('shared material on plot slabs, tower discs, bases',
  (ext.match(/material=\{sharedPlatformMat\}/g) || []).length === 4);
t('no per-plot platformWrap opt-in left', !ext.includes('platformWrap'));
t('no slab-material platform fallback left', !ext.includes('slabMaterial'));
t('colosseum base shared, flow only rings+core',
  ext.includes('geometry={colosseumBaseGeo} material={sharedPlatformMat}')
  && ext.includes('for (const m of [mats.ring, mats.core])'));
t('every plaza plot still mounted',
  ['NodeAlpha', 'NodeBeta', 'NodeGamma', 'NodeDelta', 'SaberForge',
   'Colosseum', 'OmegaArch', 'Excalibur', 'IceDragon', 'MilesRoom',
   'Hamunaptra', 'MiddleEarth', 'BillboardMatrix', 'Apparel']
    .every((name) => ext.includes(`name="${name}"`)));

// Discovery rings: instanced shared platform discs, fog-off
// variant of the same cached load, tap goes to the program.
const rings = readFileSync(new URL('../app/skyscraper/components/DiscoveryRings.jsx', import.meta.url), 'utf8');
t('discovery platforms instanced with shared material',
  rings.includes('sharedPlatformMaterial(THREE, { fog: false })')
  && rings.includes('IGNORE_DiscoveryPlatforms')
  && rings.includes('platformGeo'));
t('discovery platform tap routes by instance',
  rings.includes('placements[e.instanceId]') && rings.includes('window.location.assign(p.route)'));

console.log(`shared-platform: ${n}/${n} pass`);
