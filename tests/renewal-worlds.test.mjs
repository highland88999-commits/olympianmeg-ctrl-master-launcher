// tests/renewal-worlds.test.mjs — Renewal 3D system law + wiring.
// Eight parts, each its own world/component; Atlantis + elevator
// access; portal graph; combined world addition; factory Aura /
// purifiers; shipping routes; remote Mordor smelting, no employees.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  RENEWAL_WORLDS, RENEWAL_FLOWS, RENEWAL_COMBINED_ROUTE, RENEWAL_ELEVATOR_FLOOR,
  renewalRoute, worldBySlug, portalsFor, combinedPortals, flowsFor,
  districtPosition, processState,
} from '../lib/renewal/worlds.js';
import { DIRECTORY, searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { SUBPROCESSES, subprocessesFor, subprocessState } from '../lib/renewal/subprocesses.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };

check('eight parts in chain order, Atlantis seven, Beyond last', () => {
  assert.equal(RENEWAL_WORLDS.length, 8);
  RENEWAL_WORLDS.forEach((w, i) => assert.equal(w.index, i + 1));
  assert.equal(worldBySlug('atlantis').index, 7);
  assert.equal(worldBySlug('beyond-the-gods').index, 8);
  assert.equal(RENEWAL_COMBINED_ROUTE, '/renewal');
});

check('each part has its own route on disk plus combined', () => {
  assert.ok(existsSync(path.join(root, 'app/renewal/page.jsx')));
  for (const w of RENEWAL_WORLDS) {
    const page = path.join(root, 'app', renewalRoute(w).slice(1), 'page.jsx');
    assert.ok(existsSync(page), `${renewalRoute(w)} missing`);
    assert.ok(readFileSync(page, 'utf8').includes(`slug="${w.slug}"`));
  }
});

check('portal graph: neighbours, Atlantis, combined, elevator, no dupes', () => {
  for (const w of RENEWAL_WORLDS) {
    const portals = portalsFor(w);
    const routes = portals.map((p) => p.route);
    assert.equal(new Set(routes).size, routes.length, `${w.slug} duplicate portal`);
    assert.ok(routes.includes('/renewal'), `${w.slug} missing combined`);
    assert.ok(routes.includes('/skyscraper'), `${w.slug} missing elevator`);
    assert.ok(routes.includes(w.index === 7 ? '/atlantis' : '/renewal/atlantis'), `${w.slug} missing Atlantis`);
    if (w.index > 1) assert.ok(routes.includes(renewalRoute(RENEWAL_WORLDS[w.index - 2])));
    if (w.index < 8) assert.ok(routes.includes(renewalRoute(RENEWAL_WORLDS[w.index])));
  }
  const combined = combinedPortals().map((p) => p.route);
  for (const w of RENEWAL_WORLDS) assert.ok(combined.includes(renewalRoute(w)));
  assert.ok(combined.includes('/atlantis') && combined.includes('/skyscraper'));
});

check('factory law: Aura + purifiers factory-built, Mordor remote no employees', () => {
  assert.equal(worldBySlug('air-purifiers').factory, true);
  assert.equal(worldBySlug('aura-genesis').factory, true);
  assert.equal(worldBySlug('aetheris-business').factory, true);
  const mordor = worldBySlug('mordor');
  assert.equal(mordor.remote, true);
  assert.match(mordor.summary, /no employees on site/);
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  assert.match(scene, /NO EMPLOYEES ON SITE/);
  assert.match(scene, /remote drones only — no people/);
  assert.match(scene, /PURIFIER FACTORY/);
  assert.match(scene, /AURA GENESIS FACTORY/);
});

check('shipping routes connect the chain', () => {
  assert.ok(RENEWAL_FLOWS.length >= 10);
  const has = (a, b) => RENEWAL_FLOWS.some((f) => f.from === a && f.to === b);
  assert.ok(has(5, 6), 'extraction -> Mordor');
  assert.ok(has(6, 7), 'Karbonite -> Atlantis');
  assert.ok(has(4, 7), 'Aura -> Atlantis');
  assert.ok(has(7, 8) && has(8, 7), 'Atlantis <-> Beyond');
  for (const w of RENEWAL_WORLDS) assert.ok(flowsFor(w.index).length >= 1, `${w.slug} isolated`);
  assert.ok(RENEWAL_WORLDS.every((w) => w.shipping.length >= 1));
});

check('combined layout: Atlantis centre, seven districts around', () => {
  assert.deepEqual(districtPosition(7), { x: 0, z: 0 });
  const seen = new Set();
  for (const w of RENEWAL_WORLDS) {
    const p = districtPosition(w.index);
    const key = `${Math.round(p.x)},${Math.round(p.z)}`;
    assert.ok(!seen.has(key), `district overlap ${key}`);
    seen.add(key);
    if (w.index !== 7) assert.ok(Math.hypot(p.x, p.z) > 100);
  }
});

check('elevator directory reaches combined + every part on Floor 17', () => {
  assert.equal(RENEWAL_ELEVATOR_FLOOR, 17);
  const routes = DIRECTORY.filter((e) => e.floor === 17).map((e) => e.route);
  assert.ok(routes.includes('/renewal'));
  for (const w of RENEWAL_WORLDS) assert.ok(routes.includes(renewalRoute(w)), `${w.slug} not in elevator`);
  assert.ok(searchDirectory('mordor').some((e) => e.route === '/renewal/mordor'));
  assert.ok(searchDirectory('aura').some((e) => e.route === '/renewal/aura-genesis'));
});

check('Atlantis + Renewal Plan lead into the system', () => {
  const atlantis = readFileSync(path.join(root, 'app/atlantis/page.jsx'), 'utf8');
  assert.match(atlantis, /href="\/renewal"/);
  assert.match(atlantis, /CHAIN/);
  const plan = readFileSync(path.join(root, 'app/renewal-plan/page.jsx'), 'utf8');
  assert.match(plan, /Enter the Renewal 3D system/);
  assert.match(plan, /Enter 3D world/);
  assert.doesNotMatch(plan, /coming soon|under construction/i);
});

check('scene + page wiring: guard, controls, portals, honest simulation', () => {
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  for (const needle of ['guardCanvasContext', 'buildDistrict', 'RENEWAL_FLOWS', 'portalMeshes', 'backpack behind', 'SHIPPING ROUTES LIVE · SIMULATION']) {
    assert.ok(scene.includes(needle), `scene missing ${needle}`);
  }
  const page = readFileSync(path.join(root, 'components/renewal/RenewalWorldPage.jsx'), 'utf8');
  for (const needle of ['ControlsCore', 'onToggleView', 'simulation', 'no employees on site']) {
    assert.ok(page.includes(needle), `page missing ${needle}`);
  }
  const state = processState(worldBySlug('mordor'), 10);
  assert.equal(state.simulated, true);
  assert.ok(state.stage >= 0 && state.stage < worldBySlug('mordor').process.length);
});


check('wrap law: every material texture-wrapped mirrored, zero bare, magenta unused, solid character', () => {
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  assert.match(scene, /MirroredRepeatWrapping/);
  assert.doesNotMatch(scene, /MeshBasicMaterial|LineBasicMaterial/);
  for (const m of scene.matchAll(/new THREE\.(MeshStandardMaterial|MeshPhysicalMaterial|SpriteMaterial)\(\{([^}]*)\}/g)) {
    assert.ok(m[2].includes('map:'), `bare material: ${m[0].slice(0, 90)}`);
  }
  assert.match(scene, /const mat = \(color, opts = \{\}\)/);
  assert.match(scene, /map: matTexCache/);
  assert.doesNotMatch(scene, /opacity: 0\.88|opacity: 0\.92/); // solid character
  const all = scene + readFileSync(path.join(root, 'lib/renewal/worlds.js'), 'utf8');
  assert.doesNotMatch(all, /#ff00ff|#e879f9|0xff00ff|magenta/i);
  const page = readFileSync(path.join(root, 'components/renewal/RenewalWorldPage.jsx'), 'utf8');
  assert.equal((page.match(/ALL 8/g) || []).length, 1, 'duplicate ALL 8 orb');
});


check('video carousel: spiral rings of node-demo panels, tap-only, phone-safe', () => {
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  for (const needle of ['video carousel', 'RENEWAL_PLAN_NODES', 'VideoTexture', 'helixCurve',
    'tapMeshes', 'playsInline', 'only the two nearest panels play', 'carouselVideos']) {
    assert.ok(scene.includes(needle), `carousel missing ${needle}`);
  }
  // panels are tap-only: walk-through loop still iterates portalMeshes alone
  assert.match(scene, /for \(const p of portalMeshes\)/);
});


check('video uplink: own Persymphony program from Skyscraper screens, honest gap', () => {
  assert.ok(existsSync(path.join(root, 'app/persymphony/video-uplink/page.jsx')));
  const scene = readFileSync(path.join(root, 'components/persymphony/VideoUplinkScene.jsx'), 'utf8');
  for (const needle of ['VIDEO MATRIX UPLINK', 'BillboardNode', 'spiral rings', 'VideoTexture',
    'guardCanvasContext', 'MirroredRepeatWrapping', 'no live artist uplink is wired']) {
    assert.ok(scene.includes(needle), `uplink missing ${needle}`);
  }
  assert.doesNotMatch(scene, /MeshBasicMaterial|LineBasicMaterial/);
  const arena = readFileSync(path.join(root, 'app/persymphony/page.jsx'), 'utf8');
  assert.match(arena, /href="\/persymphony\/video-uplink"/);
  assert.ok(searchDirectory('video uplink').some((e) => e.route === '/persymphony/video-uplink'));
});

console.log(`\n${passed} renewal-worlds tests passed`);


check('Mordor legacy page is fullscreen 3D with purifiers on top', () => {
  const legacy = readFileSync(path.join(root, 'app/mordor-smelting/page.jsx'), 'utf8');
  assert.match(legacy, /RenewalWorldPage/);
  assert.match(legacy, /slug="mordor"/);
  assert.match(legacy, /hideModule/);
  assert.doesNotMatch(legacy, /argus|createScene|input type="range"/);
  assert.match(legacy, /HOTSPOTS/);
  assert.match(legacy, /STAGES/);
  const mordor = worldBySlug('mordor');
  assert.match(mordor.summary, /filtration canopy/);
  assert.match(mordor.summary, /air purifiers captures the exhaust/);
  assert.ok(mordor.systems.some((s) => /Air purifiers on top/.test(s)));
  assert.ok(mordor.process.some((s) => /Filter exhaust through canopy/.test(s)));
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  for (const needle of ['AIR PURIFIERS ON TOP', 'FILTRATION CANOPY · CLEAN AIR OUT', 'EXHAUST CAPTURED · NEVER RAW',
    'THE MAW · DEEP-WATER PORT', 'INTAKE SILOS', 'EYE OF ARTEMIS · REMOTE OPS', 'COOLING DRYDOCKS', 'canopyY']) {
    assert.ok(scene.includes(needle), `scene missing ${needle}`);
  }
});

check('rest of the legacy list is fullscreen 3D, content preserved in INFO', () => {
  const legacyPages = [
    ['app/aetheris/page.jsx', 'air-purifiers', ['PLAN_SECTIONS', 'SWAP_STAGES', 'fictional UNIT_07', '/renewal/aetheris-business']],
    ['app/olympus-aetheris/page.jsx', 'installation-tracking', ['CITIES', 'CONDITIONS', 'Simulated']],
    ['app/waste-extraction/page.jsx', 'waste-extraction', ['FEEDS', 'ambient viewport']],
    ['app/aura-genesis/page.jsx', 'aura-genesis', ['Prototype, honestly', 'energy numbers do not close']],
    ['app/beyond-the-gods/page.jsx', 'beyond-the-gods', ['Future part, honestly', 'last in the chain']],
    ['app/mordor-smelting/page.jsx', 'mordor', ['HOTSPOTS', 'STAGES']],
  ];
  for (const [rel, slug, needles] of legacyPages) {
    const src = readFileSync(path.join(root, rel), 'utf8');
    assert.match(src, /RenewalWorldPage/, `${rel} not a Renewal world`);
    assert.ok(src.includes(`slug="${slug}"`), `${rel} wrong slug`);
    assert.match(src, /hideModule/, `${rel} missing hideModule`);
    assert.doesNotMatch(src, /min-h-dvh|max-w-6xl|input type="range"|aeth-panel|wx-frame/, `${rel} still boxed`);
    for (const needle of needles) assert.ok(src.includes(needle), `${rel} missing ${needle}`);
  }
  // Every part now has a legacy-style route; Atlantis already fullscreen.
  for (const w of RENEWAL_WORLDS) assert.ok(w.legacy, `${w.slug} has no legacy route`);
  assert.equal(worldBySlug('aura-genesis').legacy, '/aura-genesis');
  assert.equal(worldBySlug('beyond-the-gods').legacy, '/beyond-the-gods');
  // MODULE duplicate orb deleted from the shared shell.
  const shell = readFileSync(path.join(root, 'components/renewal/RenewalWorldPage.jsx'), 'utf8');
  assert.doesNotMatch(shell, /<OrbLabel>MODULE<\/OrbLabel>/);
  assert.match(shell, /fixed inset-0/);
  assert.match(shell, /calc\(100vw - 150px\)/); // title pill clear of orb columns
});

check('subprocesses: every part detailed, machinery built in scene, INFO lists them', () => {
  for (const w of RENEWAL_WORLDS) {
    const stages = subprocessesFor(w.index);
    assert.ok(stages.length >= 4, `${w.slug} subprocesses thin`);
    for (const st of stages) for (const k of ['name','machine','detail','out']) assert.ok(st[k], `${w.slug} missing ${k}`);
    const state = subprocessState(w.index, 20);
    assert.equal(state.simulated, true);
    assert.ok(state.stage < stages.length);
  }
  const extraction = subprocessesFor(5).map((s) => s.name).join(' ');
  assert.match(extraction, /Landfill bench excavation/);
  assert.match(extraction, /Sort \+ recover first/);
  assert.match(extraction, /Hazard removal/);
  assert.match(subprocessesFor(4).map((s) => s.detail).join(' '), /no combustion engine/);
  assert.match(subprocessesFor(4).map((s) => s.name).join(' '), /Test-loop drive/);
  assert.match(subprocessesFor(6).map((s) => s.detail).join(' '), /No employees on site/);
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  for (const needle of ['buildSubprocesses', 'LANDFILL BENCHES', 'EXCAVATOR', 'MAGNET · EDDY · OPTICAL SORT',
    'BALE PRESS', 'ASSEMBLY ROBOTS · CAR LINE', 'THE CAR ITSELF', 'AIRFLOW QC', 'REMOTE POUR',
    'HEX MOULDS', 'SHIPPING DOCK · LOADING', 'SUBPROCESSES · SIMULATION']) {
    assert.ok(scene.includes(needle), `scene missing ${needle}`);
  }
  const page = readFileSync(path.join(root, 'components/renewal/RenewalWorldPage.jsx'), 'utf8');
  assert.match(page, /Subprocesses/);
  assert.match(page, /subprocessesFor/);
});

check('master compass + actual air units video uplink style', () => {
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  for (const n of ['ACTUAL AIR UNITS · VIDEO UPLINK PANELS','360° BASE INTAKE','lookYaw']) assert.ok(scene.includes(n), n);
  const page = readFileSync(path.join(root, 'components/renewal/RenewalWorldPage.jsx'), 'utf8');
  for (const n of ['Compass to every Renewal part','districtPosition','RENEWAL_WORLDS.map']) assert.ok(page.includes(n), n);
});

check('sky wraps + lighting every district and master', () => {
  const scene = readFileSync(path.join(root, 'components/renewal/RenewalScene.jsx'), 'utf8');
  for (const n of ['skyWrapTexture', 'SKY WRAP', 'BackSide', 'sunDisc', 'sunHalo',
    'LIGHTING LAW', 'AmbientLight(0xdfeaf2, 0.5)', 'districtLight(world, pos.x, pos.z',
    'districtLight(focus, 0, -6', 'ACESFilmicToneMapping', 'skyDome.rotation.y']) {
    assert.ok(scene.includes(n), `scene missing ${n}`);
  }
  // every world carries its own sky/fog/accent for its dome + light
  for (const w of RENEWAL_WORLDS) {
    assert.ok(w.sky && w.fog && w.accent && w.ground, `${w.slug} sky data missing`);
  }
  assert.doesNotMatch(scene, /#ff00ff|magenta/i);
});
