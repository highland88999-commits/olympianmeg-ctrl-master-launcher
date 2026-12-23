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
import { NYC_ZONES, NYC_WITHOUT_ROUTE, nycPortals, nycTimeline, clampNycYear } from '../lib/renewal/new-york-without.js';
import { MOSCOW_WITHOUT, LONDON_WITHOUT, cityPortals, cityTimeline, clampCityYear } from '../lib/renewal/city-without.js';
import { MOSCOW_CLEAN, LONDON_CLEAN, cleanPortals, cleanCityState } from '../lib/renewal/city-clean.js';
import { isUniversalRealmRoute } from '../lib/world/universal-controls.js';
import { WITHOUT_ZONES, WITHOUT_RENEWAL_ROUTE, withoutZonePosition, withoutPortals, withoutState, WITHOUT_YEAR_MIN, WITHOUT_YEAR_MAX, WITHOUT_YEAR_STEP, clampWithoutYear, withoutTimeline } from '../lib/renewal/without-renewal.js';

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
  assert.doesNotMatch(scene, /edmonton/i);
});

check('without renewal: eight failure zones, no Atlantis centre, honest simulation', () => {
  assert.equal(WITHOUT_ZONES.length, 8);
  WITHOUT_ZONES.forEach((z, i) => {
    assert.equal(z.index, i + 1);
    assert.ok(z.failure && z.scene && z.part, `${z.name} incomplete`);
  });
  assert.equal(WITHOUT_RENEWAL_ROUTE, '/renewal/without-renewal');
  assert.ok(existsSync(path.join(root, 'app/renewal/without-renewal/page.jsx')));
  assert.deepEqual(withoutZonePosition(7), { x: 0, z: 0 }); // garbage patch centre
  const seen = new Set();
  for (const z of WITHOUT_ZONES) {
    const p = withoutZonePosition(z.index);
    const key = `${Math.round(p.x)},${Math.round(p.z)}`;
    assert.ok(!seen.has(key), `zone overlap ${key}`);
    seen.add(key);
  }
  const routes = withoutPortals().map((p) => p.route);
  for (const r of ['/renewal', '/renewal/atlantis', '/atlantis', '/renewal-plan', '/skyscraper']) {
    assert.ok(routes.includes(r), `without portal missing ${r}`);
  }
  assert.equal(new Set(routes).size, routes.length);
  assert.ok(combinedPortals().some((p) => p.route === WITHOUT_RENEWAL_ROUTE));
  const floor17 = DIRECTORY.filter((e) => e.floor === 17).map((e) => e.route);
  assert.ok(floor17.includes(WITHOUT_RENEWAL_ROUTE));
  assert.ok(searchDirectory('without renewal').some((e) => e.route === WITHOUT_RENEWAL_ROUTE));
  const state = withoutState(12);
  assert.equal(state.simulated, true);
  const scene = readFileSync(path.join(root, 'components/renewal/WithoutRenewalScene.jsx'), 'utf8');
  for (const n of ['guardCanvasContext', 'smogSkyTexture', 'SKY WRAP', 'BackSide', 'sunDisc',
    'AmbientLight(0xd8cbb8, 0.5)', 'ATLANTIS NEVER BUILT', 'AIR NEVER FILTERED',
    'WASTE BURIED, NEVER EXTRACTED', 'BURNED RAW', 'COMBUSTION FOREVER',
    'HONEST SIMULATION', 'backpack behind', 'portalMeshes']) {
    assert.ok(scene.includes(n), `without scene missing ${n}`);
  }
  assert.doesNotMatch(scene, /MeshBasicMaterial|LineBasicMaterial/);
  for (const m of scene.matchAll(/new THREE\.(MeshStandardMaterial|MeshPhysicalMaterial|SpriteMaterial)\(\{([^}]*)\}/g)) {
    assert.ok(m[2].includes('map:'), `bare material: ${m[0].slice(0, 90)}`);
  }
  assert.doesNotMatch(scene, /#ff00ff|magenta/i);
  const page = readFileSync(path.join(root, 'components/renewal/WithoutRenewalPage.jsx'), 'utf8');
  for (const n of ['ControlsCore', 'onToggleView', 'fixed inset-0', 'calc(100vw - 150px)',
    'Compass to every failure zone', 'not a forecast']) {
    assert.ok(page.includes(n), `without page missing ${n}`);
  }
});

check('without renewal timeline: 100 to 10000 in 100 steps, world worsens each step', () => {
  assert.equal(WITHOUT_YEAR_MIN, 100);
  assert.equal(WITHOUT_YEAR_MAX, 10000);
  assert.equal(WITHOUT_YEAR_STEP, 100);
  assert.equal(clampWithoutYear(0), 100);
  assert.equal(clampWithoutYear(149), 100);
  assert.equal(clampWithoutYear(150), 200);
  assert.equal(clampWithoutYear(99999), 10000);
  let prev = null;
  for (let y = 100; y <= 10000; y += 100) {
    const tl = withoutTimeline(y);
    assert.equal(tl.year, y);
    assert.equal(tl.simulated, true);
    assert.ok(tl.era);
    if (prev) {
      assert.ok(tl.smog > prev.smog, `smog flat at ${y}`);
      assert.ok(tl.waste > prev.waste, `waste flat at ${y}`);
      assert.ok(tl.patch > prev.patch, `patch flat at ${y}`);
      assert.ok(tl.seaRise > prev.seaRise, `sea flat at ${y}`);
      assert.ok(tl.crumble > prev.crumble, `crumble flat at ${y}`);
      assert.ok(tl.fire > prev.fire, `fire flat at ${y}`);
      assert.ok(tl.sunDim < prev.sunDim, `sun flat at ${y}`);
    }
    prev = tl;
  }
  assert.equal(withoutTimeline(100).gulls, true);
  assert.equal(withoutTimeline(10000).gulls, false);
  assert.equal(withoutTimeline(10000).traffic, 0);
  const scene = readFileSync(path.join(root, 'components/renewal/WithoutRenewalScene.jsx'), 'utf8');
  for (const n of ['TIMELINE: 100 -> 10,000 years', 'withoutTimeline(year)', 'dyn.mounds', 'dyn.debris',
    'dyn.towers', 'seaRise', 'appliedYear']) {
    assert.ok(scene.includes(n), `timeline scene missing ${n}`);
  }
  const page = readFileSync(path.join(root, 'components/renewal/WithoutRenewalPage.jsx'), 'utf8');
  for (const n of ['YEAR {year.toLocaleString()} WITHOUT RENEWAL', 'type="range"', 'step={WITHOUT_YEAR_STEP}',
    'min={WITHOUT_YEAR_MIN}', 'max={WITHOUT_YEAR_MAX}', 'Play timeline', 'yearRef',
    'top: 118', 'top: 232', 'tickYear', '[100, 2500, 5000, 7500, 10000]']) {
    assert.ok(page.includes(n), `timeline page missing ${n}`);
  }
});

check('new york without renewal: mirrored city, labelled problems, timeline worsens', () => {
  assert.equal(NYC_WITHOUT_ROUTE, '/renewal/new-york-without-renewal');
  assert.ok(existsSync(path.join(root, 'app/renewal/new-york-without-renewal/page.jsx')));
  assert.equal(NYC_ZONES.length, 8);
  assert.ok(NYC_ZONES.every((z) => z.name && z.failure && Number.isFinite(z.x) && Number.isFinite(z.z)));
  const routes = nycPortals().map((p) => p.route);
  for (const r of ['/renewal/without-renewal', '/new-york-city', '/renewal', '/renewal-plan', '/skyscraper']) assert.ok(routes.includes(r), r);
  assert.ok(withoutPortals().some((p) => p.route === NYC_WITHOUT_ROUTE));
  assert.ok(combinedPortals().some((p) => p.route === NYC_WITHOUT_ROUTE));
  assert.ok(DIRECTORY.some((d) => d.floor === 17 && d.route === NYC_WITHOUT_ROUTE));
  assert.equal(clampNycYear(0), 0); assert.equal(clampNycYear(-50), 0); assert.equal(clampNycYear(99999), 10000);
  // TODAY baseline: managed, but garbage everywhere, downtown already bad
  const today = nycTimeline(0);
  assert.match(today.era, /TODAY/);
  assert.ok(today.garbage > 0 && today.downtown >= 0.65, 'today baseline litter/downtown');
  assert.ok(today.windGarbage >= 200 && today.groundLitter >= 300, 'today wind/ground garbage present');
  assert.ok(today.traffic === 1 && today.flood === 0 && today.crumble === 0, 'today managed');
  let prev = null;
  for (let y = 0; y <= 10000; y += 100) {
    const tl = nycTimeline(y);
    assert.equal(tl.simulated, true);
    if (prev) {
      assert.ok(tl.garbage > prev.garbage && tl.plants > prev.plants && tl.smog > prev.smog
        && tl.flood > prev.flood && tl.crumble > prev.crumble && tl.sunDim < prev.sunDim, `nyc flat at ${y}`);
      // wind-blown garbage grows in ratio to the landfills
      assert.ok(tl.landfill > prev.landfill && tl.windGarbage >= prev.windGarbage
        && tl.windSpeed > prev.windSpeed && tl.groundLitter >= prev.groundLitter, `wind flat at ${y}`);
    }
    prev = tl;
  }
  const scene = readFileSync(path.join(root, 'components/renewal/NewYorkWithoutScene.jsx'), 'utf8');
  for (const n of ['WASTE PLANTS TOO BIG', 'GARBAGE STREETS', 'CENTRAL PARK LANDFILL', 'TIMES SQUARE DEAD',
    'EMPIRE STATE', 'CHRYSLER', 'STATUE OF LIBERTY', 'HUDSON RIVER', 'EAST RIVER', 'BROOKLYN BRIDGE',
    'FLOODED', 'SMOG OVER MANHATTAN', 'COMBUSTION AVENUES', 'HARBOR GARBAGE PATCH',
    'MirroredRepeatWrapping', 'guardCanvasContext', 'AmbientLight', 'nycTimeline(year)', 'dyn.piles', 'dyn.plants',
    'WINDSTORM', 'InstancedMesh', 'windGarbage', 'groundLitter', 'faceSlap', 'cardboard',
    'TODAY: GARBAGE EVERYWHERE', 'DOWNTOWN ALREADY BAD', 'WIND-BLOWN GARBAGE',
    "'windows'", "'road'", "'water'", "'trash'", "'hazard'", "'screen'", "'tile'"]) {
    assert.ok(scene.includes(n), `nyc scene missing ${n}`);
  }
  assert.doesNotMatch(scene, /MeshBasicMaterial|LineBasicMaterial/);
  for (const m of scene.matchAll(/new THREE\.(MeshStandardMaterial|MeshPhysicalMaterial|SpriteMaterial)\(\{([^}]*)\}/g)) {
    assert.ok(m[2].includes('map:'), `bare material: ${m[0].slice(0, 90)}`);
  }
  assert.doesNotMatch(scene, /#ff00ff|magenta/i);
  const page = readFileSync(path.join(root, 'components/renewal/NewYorkWithoutPage.jsx'), 'utf8');
  for (const n of ['ControlsCore', 'fixed inset-0', 'calc(100vw - 150px)', 'Compass to every problem zone',
    'type="range"', 'step={NYC_YEAR_STEP}', 'Play timeline', 'not a forecast', 'waste plants got too',
    'TODAY', 'everywhere you go', 'downtown core is pretty bad', 'ratio to the landfills',
    'slaps you in the face', 'texture wrap']) {
    assert.ok(page.includes(n), `nyc page missing ${n}`);
  }
});


check('moscow + london without renewal: exact mirrors, labelled problems, timeline worsens', () => {
  for (const city of [MOSCOW_WITHOUT, LONDON_WITHOUT]) {
    assert.ok(existsSync(path.join(root, 'app', city.route.slice(1), 'page.jsx')), `${city.slug} route missing`);
    assert.equal(city.zones.length, 8, `${city.slug} zones`);
    assert.ok(city.zones.every((z) => z.name && z.failure && Number.isFinite(z.x) && Number.isFinite(z.z)));
    assert.ok(city.landmarks.length >= 10, `${city.slug} landmarks`);
    assert.ok(city.streets.length >= 12, `${city.slug} streets`);
    assert.ok(city.river.length >= 7, `${city.slug} river bend`);
    const routes = cityPortals(city).map((p) => p.route);
    for (const r of ['/renewal/without-renewal', '/renewal/new-york-without-renewal', '/renewal', '/renewal-plan', '/skyscraper']) {
      assert.ok(routes.includes(r), `${city.slug} portal ${r}`);
    }
    assert.ok(!routes.includes(city.route), `${city.slug} self portal`);
    assert.ok(withoutPortals().some((p) => p.route === city.route), `${city.slug} without portal in`);
    assert.ok(combinedPortals().some((p) => p.route === city.route), `${city.slug} combined portal in`);
    assert.ok(nycPortals().some((p) => p.route === city.route), `${city.slug} nyc portal in`);
    assert.ok(DIRECTORY.some((d) => d.floor === 17 && d.route === city.route), `${city.slug} directory`);
    assert.equal(clampCityYear(0), 0); assert.equal(clampCityYear(-50), 0); assert.equal(clampCityYear(99999), 10000);
    const today = cityTimeline(city, 0);
    assert.match(today.era, /TODAY/);
    assert.ok(today.garbage > 0 && today.downtown >= 0.65, `${city.slug} today baseline`);
    assert.ok(today.windGarbage >= 200 && today.groundLitter >= 300, `${city.slug} today wind/ground garbage`);
    assert.ok(today.traffic === 1 && today.flood === 0 && today.crumble === 0, `${city.slug} today managed`);
    let prev = null;
    for (let y = 0; y <= 10000; y += 100) {
      const tl = cityTimeline(city, y);
      assert.equal(tl.simulated, true);
      if (prev) {
        assert.ok(tl.garbage > prev.garbage && tl.plants > prev.plants && tl.smog > prev.smog
          && tl.flood > prev.flood && tl.crumble > prev.crumble && tl.sunDim < prev.sunDim, `${city.slug} flat at ${y}`);
        assert.ok(tl.landfill > prev.landfill && tl.windGarbage >= prev.windGarbage
          && tl.windSpeed > prev.windSpeed && tl.groundLitter >= prev.groundLitter, `${city.slug} wind flat at ${y}`);
      }
      prev = tl;
    }
  }
  // exact-mirror anchors: Kremlin west of Red Square, St Basil's
  // south-east of it, Moscow City west, Ostankino north-east;
  // Westminster west, Eye south bank opposite, Hyde Park west,
  // Shard south bank, Tower Bridge east.
  const msk = Object.fromEntries(MOSCOW_WITHOUT.landmarks.map((l) => [l.type, l]));
  assert.ok(msk.kremlin.x < msk.screens.x && msk.onion.z > msk.screens.z, 'moscow centre mirror');
  assert.ok(msk.skyscrapers.x < -100 && msk.needle.x > 80 && msk.needle.z < -100, 'moscow city/ostankino mirror');
  const ldn = Object.fromEntries(LONDON_WITHOUT.landmarks.map((l) => [l.type, l]));
  assert.ok(ldn.clocktower.x < -50 && ldn.eye.z > ldn.clocktower.z, 'westminster/eye mirror');
  assert.ok(ldn.shard.z > 40 && ldn.towerbridge.x > 120, 'shard/tower bridge mirror');
  assert.ok(LONDON_WITHOUT.parks[0].x < -100, 'hyde park west');
  const lib = readFileSync(path.join(root, 'lib/renewal/city-without.js'), 'utf8');
  for (const n of ['THE KREMLIN', 'ST BASIL', 'RED SQUARE', 'GARDEN RING', 'TVERSKAYA', 'MOSKVA RIVER',
    'OSTANKINO', 'MOSCOW CITY', 'FLOODED METRO', 'ZARYADYE',
    'BIG BEN', 'LONDON EYE', 'TOWER BRIDGE', 'HYDE PARK', 'TRAFALGAR', 'RIVER THAMES',
    'BUCKINGHAM PALACE', 'ST PAUL', 'THE SHARD', 'FLOODED TUBE', 'Exact mirrors']) {
    assert.ok(lib.includes(n), `city lib missing ${n}`);
  }
  const scene = readFileSync(path.join(root, 'components/renewal/CityWithoutScene.jsx'), 'utf8');
  for (const n of ['WASTE PLANTS TOO BIG', 'GARBAGE STREETS', 'AIR NEVER FILTERED',
    'MirroredRepeatWrapping', 'guardCanvasContext', 'AmbientLight', 'cityTimeline(city, year)',
    'dyn.piles', 'dyn.plants', 'WINDSTORM', 'InstancedMesh', 'windGarbage', 'groundLitter',
    'faceSlap', 'cardboard', 'TODAY: GARBAGE EVERYWHERE', 'CENTRE ALREADY BAD',
    'WIND-BLOWN GARBAGE', "'windows'", "'road'", "'water'", "'trash'", "'hazard'", "'screen'", "'tile'",
    'kremlin', 'onion', 'clocktower', 'towerbridge', 'gherkin', 'shard']) {
    assert.ok(scene.includes(n), `city scene missing ${n}`);
  }
  assert.doesNotMatch(scene, /MeshBasicMaterial|LineBasicMaterial/);
  for (const m of scene.matchAll(/new THREE\.(MeshStandardMaterial|MeshPhysicalMaterial|SpriteMaterial)\(\{([^}]*)\}/g)) {
    assert.ok(m[2].includes('map:'), `bare material: ${m[0].slice(0, 90)}`);
  }
  assert.doesNotMatch(scene, /#ff00ff|magenta/i);
  const page = readFileSync(path.join(root, 'components/renewal/CityWithoutPage.jsx'), 'utf8');
  for (const n of ['ControlsCore', 'fixed inset-0', 'calc(100vw - 150px)', 'Compass to every problem zone',
    'type="range"', 'step={CITY_YEAR_STEP}', 'Play timeline', 'not a forecast',
    'TODAY', 'everywhere you go', 'centre is pretty bad', 'ratio to the landfills',
    'slaps you in the face', 'texture wrap', 'top: 118', 'clean ? 156 : 232']) {
    assert.ok(page.includes(n), `city page missing ${n}`);
  }
});

check('moscow + london clean mirrors: same layout, living city, no timeline/garbage', () => {
  const pairs = [[MOSCOW_CLEAN, MOSCOW_WITHOUT], [LONDON_CLEAN, LONDON_WITHOUT]];
  for (const [city, without] of pairs) {
    assert.equal(city.clean, true, `${city.slug} clean flag`);
    assert.equal(city.route, `/${city.slug}`, `${city.slug} top-level route`);
    assert.equal(city.withoutRoute, without.route, `${city.slug} without twin`);
    assert.ok(existsSync(path.join(root, 'app', city.route.slice(1), 'page.jsx')), `${city.slug} route missing`);
    const routePage = readFileSync(path.join(root, 'app', city.route.slice(1), 'page.jsx'), 'utf8');
    assert.ok(routePage.includes('CleanCityPage'), `${city.slug} route wrapper`);
    // exact mirror: geometry identical to the Without city
    assert.deepEqual(city.river, without.river, `${city.slug} river mirror`);
    assert.deepEqual(city.streets, without.streets, `${city.slug} streets mirror`);
    assert.deepEqual(city.spawn, without.spawn, `${city.slug} spawn mirror`);
    assert.deepEqual(city.trafficStreets, without.trafficStreets, `${city.slug} traffic mirror`);
    assert.deepEqual(city.transitSpots, without.transitSpots, `${city.slug} transit mirror`);
    assert.deepEqual(
      city.landmarks.map((l) => [l.type, l.x, l.z, l.scale]),
      without.landmarks.map((l) => [l.type, l.x, l.z, l.scale]),
      `${city.slug} landmark mirror`);
    assert.deepEqual(
      city.parks.map((park) => [park.x, park.z, park.w, park.d]),
      without.parks.map((park) => [park.x, park.z, park.w, park.d]),
      `${city.slug} park mirror`);
    // clean words only: no problem-zone language anywhere in config
    assert.doesNotMatch(JSON.stringify(city),
      /garbage|smog|landfill|leachate|flooded|choked|rusting|soot|waste plant|dead|timeline/i,
      `${city.slug} clean config carries problem words`);
    assert.ok(city.parks.every((park) => park.sign === 'GREEN AND OPEN'), `${city.slug} parks green`);
    assert.equal(city.sights.length, 8, `${city.slug} compass sights`);
    assert.ok(city.sights.every((z, i) => z.index === i + 1 && z.blurb && Number.isFinite(z.x)),
      `${city.slug} sights numbered`);
    const routes = cleanPortals(city).map((portal) => portal.route);
    for (const r of [without.route, '/paris', '/new-york-city', '/renewal', '/skyscraper']) {
      assert.ok(routes.includes(r), `${city.slug} clean portal ${r}`);
    }
    assert.ok(!routes.includes(city.route), `${city.slug} clean self portal`);
    assert.equal(new Set(routes).size, routes.length, `${city.slug} clean portal dupes`);
    // directory: Floor 9 Cities & Places + Floor 17 cross-link
    assert.ok(DIRECTORY.some((d) => d.floor === 9 && d.route === city.route), `${city.slug} floor 9 directory`);
    assert.ok(DIRECTORY.some((d) => d.floor === 17 && d.route === city.route), `${city.slug} floor 17 directory`);
    assert.ok(searchDirectory(city.name).some((d) => d.route === city.route), `${city.slug} directory search`);
    assert.equal(isUniversalRealmRoute(city.route), true, `${city.slug} fullscreen realm`);
  }
  assert.ok(cleanPortals(MOSCOW_CLEAN).some((portal) => portal.route === '/london'), 'moscow sister portal');
  assert.ok(cleanPortals(LONDON_CLEAN).some((portal) => portal.route === '/moscow'), 'london sister portal');
  // mirror anchors still true in clean labels
  const msk = Object.fromEntries(MOSCOW_CLEAN.landmarks.map((l) => [l.type, l]));
  assert.ok(msk.kremlin.x < msk.screens.x && msk.onion.z > msk.screens.z, 'clean moscow centre mirror');
  assert.match(msk.screens.name, /RED SQUARE — SCREENS LIT/);
  const ldn = Object.fromEntries(LONDON_CLEAN.landmarks.map((l) => [l.type, l]));
  assert.ok(ldn.eye.z > ldn.clocktower.z && ldn.towerbridge.x > 120, 'clean london mirror');
  assert.match(ldn.eye.name, /LONDON EYE — TURNING/);
  assert.match(cleanCityState(0).stageLabel, /Traffic flowing/);
  // scene: clean branches present, problem systems gated off
  const scene = readFileSync(path.join(root, 'components/renewal/CityWithoutScene.jsx'), 'utf8');
  for (const n of ['cleanSkyTexture', 'BLUE SKY · SUN OUT', 'CLEAN AND LIVING', 'RIVER CLEAN · BOATS OUT',
    'TRAFFIC FLOWING', 'parkDef.sign', 'SCREEN ${i + 1} — LIT', "'litwindows'", "'cleanroad'",
    "'cleanwater'", "'grass'", "'leaf'", "'pavement'", "'screenlit'", "'cloud'",
    'cleanPortals(city)', 'cleanCityState(elapsed)', '__cleanCity', 'HONEST MIRROR · LIVING CITY',
    'if (!clean) {', 'if (!clean) animators.push', 'wheel.rotation.z = clean ? t * 0.12']) {
    assert.ok(scene.includes(n), `clean scene missing ${n}`);
  }
  assert.doesNotMatch(scene, /MeshBasicMaterial|LineBasicMaterial/);
  for (const m of scene.matchAll(/new THREE\.(MeshStandardMaterial|MeshPhysicalMaterial|SpriteMaterial)\(\{([^}]*)\}/g)) {
    assert.ok(m[2].includes('map:'), `bare material: ${m[0].slice(0, 90)}`);
  }
  assert.doesNotMatch(scene, /#ff00ff|magenta/i);
  // page: no timeline in clean mode, compass to landmarks up top
  const page = readFileSync(path.join(root, 'components/renewal/CityWithoutPage.jsx'), 'utf8');
  for (const n of ['clean = false', 'cleanPortals(city)', 'Compass to landmarks', 'clean ? 156 : 232',
    '{!clean && (', 'Honest mirror', 'living city', 'compass points to each landmark',
    'clean-${city.slug}']) {
    assert.ok(page.includes(n), `clean page missing ${n}`);
  }
  const wrapper = readFileSync(path.join(root, 'components/renewal/CleanCityPage.jsx'), 'utf8');
  assert.ok(wrapper.includes('<CityWithoutPage city={city} clean />'), 'clean wrapper');
});
