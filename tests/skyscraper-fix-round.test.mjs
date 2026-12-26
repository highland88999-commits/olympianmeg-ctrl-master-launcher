// tests/skyscraper-fix-round.test.mjs
// Headless tests for the Skyscraper fix round (Dec 2, 2026): Neo
// animates with his arms down, Neo is the main character, the
// WebGL Deadpool is gone, the TEST HIT label is gone, Hamunaptra
// has a real route, the clouds have a floor-drop portal, the
// elevator ends, the wall screens sit level and flush, and the
// lightcycle mount is tappable. Run: node tests/skyscraper-fix-round.test.mjs
import { readFileSync, existsSync, readdirSync } from 'fs';
import { createPoseDriver, HUMANOID_BONE_MAP, RELAXED_ARM_DROP } from '../lib/kombat/pose-driver.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}
const read = (p) => readFileSync(p, 'utf8');
const near = (a, b, eps) => Math.abs(a - b) <= eps;

// --- pose driver: relaxed stance hangs the arms -------------------------
function fakeBones() {
  const m = new Map();
  for (const name of Object.values(HUMANOID_BONE_MAP)) {
    m.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 0, z: 0 } });
  }
  return m;
}
function armZ(bones, role) {
  return bones.get(HUMANOID_BONE_MAP[role]).rotation.z;
}
function armX(bones, role) {
  return bones.get(HUMANOID_BONE_MAP[role]).rotation.x;
}

const guardBones = fakeBones();
const guard = createPoseDriver({ kind: 'humanoid', bones: guardBones });
guard.apply('idle', 0.05, 0, {});
// Guard (Kombat): arms carried LOW and forward, never straight
// out at bind T-pose height (Merlin, Dec 15, 2026). Weapon arm R
// z is small positive (lowered), off arm L z negative (lowered).
t('guard idle carries arms low (R z > 0, L z > 0.3 lowered sign)', armZ(guardBones, 'upperArmR') > 0 && armZ(guardBones, 'upperArmL') < -0.3);

const relaxedBones = fakeBones();
const relaxed = createPoseDriver({ kind: 'humanoid', bones: relaxedBones, stance: 'relaxed' });
relaxed.apply('idle', 0.05, 0, {});
// Relaxed: A-pose bind rotated down by the gentle fallback drop
// (bind-aware per-arm drop on real rigs, Dec 26, 2026 — the old
// 1.25 assumed a T-pose and folded arms through the ribs).
t('relaxed idle hangs the arms (R z ~ +0.68, L z ~ -0.68)',
  near(armZ(relaxedBones, 'upperArmR'), RELAXED_ARM_DROP, 0.05)
  && near(armZ(relaxedBones, 'upperArmL'), -RELAXED_ARM_DROP, 0.05));
t('relaxed idle elbows are soft, not guard-bent (foreArm x ~ 0.3)',
  near(armX(relaxedBones, 'foreArmR'), 0.3, 0.05) && near(armX(relaxedBones, 'foreArmL'), 0.3, 0.05));

// Relaxed walk: legs still stride, arms stay down.
const walkBones = fakeBones();
const walker = createPoseDriver({ kind: 'humanoid', bones: walkBones, stance: 'relaxed' });
let maxLegSplit = 0;
for (let i = 0; i < 40; i++) {
  walker.apply('walk', 0.05, i * 0.05, { moveDir: 1 });
  maxLegSplit = Math.max(maxLegSplit, Math.abs(armX(walkBones, 'thighL') - armX(walkBones, 'thighR')));
}
t('relaxed walk strides (thighs split across the cycle)', maxLegSplit > 0.5);
t('relaxed walk keeps the arms down (|upperArm z| > 0.55)',
  Math.abs(armZ(walkBones, 'upperArmR')) > 0.55 && Math.abs(armZ(walkBones, 'upperArmL')) > 0.55);

// Drive pose is stance-independent: the same pose, either stance.
const driveGuardBones = fakeBones();
const driveRelaxedBones = fakeBones();
createPoseDriver({ kind: 'humanoid', bones: driveGuardBones }).apply('drive', 0.05, 0, {});
createPoseDriver({ kind: 'humanoid', bones: driveRelaxedBones, stance: 'relaxed' }).apply('drive', 0.05, 0, {});
t('drive pose is identical under guard and relaxed stances',
  armZ(driveGuardBones, 'upperArmR') === armZ(driveRelaxedBones, 'upperArmR')
  && armZ(driveGuardBones, 'upperArmL') === armZ(driveRelaxedBones, 'upperArmL')
  && armX(driveGuardBones, 'upperArmR') === armX(driveRelaxedBones, 'upperArmR'));

// The stance option threads through the attach chain.
t('glb-fighter threads stance to the driver', read('lib/kombat/glb-fighter.js').includes('stance'));
t('character-glb threads stance to the driver', read('lib/characters/character-glb.js').includes('stance'));
t('presence-embodiment threads stance to the driver', read('lib/characters/presence-embodiment.js').includes('stance'));
t('NexusEngine asks for the relaxed stance', read('app/skyscraper/components/NexusEngine.jsx').includes("stance: 'relaxed'"));

// --- Neo is the main character ------------------------------------------
const embodiment = read('lib/characters/embodiment.js');
t('SKYSCRAPER_DEFAULT_CHARACTER_ID is Neo (q020-neo)',
  /export const SKYSCRAPER_DEFAULT_CHARACTER_ID = 'q020-neo';/.test(embodiment));
const engine = read('app/skyscraper/components/NexusEngine.jsx');
t('NexusEngine falls back to Neo when the pick chain yields nothing',
  engine.includes('SKYSCRAPER_DEFAULT_CHARACTER_ID') && engine.includes('const effectiveId = id || SKYSCRAPER_DEFAULT_CHARACTER_ID;'));
const picker = read('components/characters/CharacterPicker.jsx');
t('CharacterPicker shows Neo as the Skyscraper default',
  picker.includes('SKYSCRAPER_DEFAULT_CHARACTER_ID') && picker.includes('Neo (main character)'));

// --- the WebGL Deadpool is gone ------------------------------------------
t('DeadpoolAvatar.jsx is deleted', !existsSync('app/skyscraper/components/DeadpoolAvatar.jsx'));
t('no DeadpoolAvatar import or render anywhere in the Skyscraper',
  !/DeadpoolAvatar/.test(read('app/skyscraper/components/NexusEngine.jsx'))
  && !/DeadpoolAvatar/.test(read('app/skyscraper/page.jsx')));
t('NexusEngine self fallback is the wireframe capsule',
  engine.includes('<mesh geometry={avatarGeo} material={avatarMat} position={[0, 1, 0]} />'));
t('Lightcycle rider fallback is the capsule in the rider wrapper',
  engine.includes('riderFallbackGeo') && engine.includes('riderFallbackMat'));

// --- TEST HIT is gone, death system stays dormant ------------------------
const page = read('app/skyscraper/page.jsx');
t('no TEST HIT button', !page.includes('TEST HIT'));
t('no takeDamage anywhere in the page', !page.includes('takeDamage'));
t('no setHp anywhere in the page (respawn no longer restores HP)', !page.includes('setHp'));
t('no hp state in the page', !/const \[hp, setHp\]/.test(page));
t('death overlay + respawn stay (isDead kept)', page.includes('isDead') && page.includes('setIsDead'));
t('entry hint lives in the shared core (drag-look + ride, no page pill)', page.includes('hint="Drag to look') && page.includes('Ride the lightcycle') && page.includes('<ControlsCore') && !page.includes('Ride the lightcycle • Enter the tower • Find Hamunaptra'));

// --- Hamunaptra has a real route ------------------------------------------
t('/hamunaptra route exists', existsSync('app/hamunaptra/page.jsx'));
const ham = read('app/hamunaptra/page.jsx');
t('route renders the same HamunaptraUniverseScene the plot uses',
  ham.includes('HamunaptraUniverseScene'));
t('route uses the plot camera (0, 50, 1000)', ham.includes('position: [0, 50, 1000]'));
t('route has an ESCAPE back to /skyscraper', ham.includes('href="/skyscraper"'));
const regSrc = read('lib/i18n/satellites.ts');
t('satellites.ts: hamunaptra entry under DUAT/GAMES',
  /\{ key: "hamunaptra", route: "\/hamunaptra", pos: "DUAT", section: "GAMES", constellation: "ZEUS" \}/.test(regSrc));
t('god-menus.js: DUAT claims hamunaptra', read('lib/god-menus.js').includes("'hamunaptra'"));
for (const code of ['en', 'el', 'es', 'fr', 'de', 'pt', 'it']) {
  const dict = JSON.parse(read(`lib/i18n/locales/${code}.json`));
  t(`${code}: sat.hamunaptra.title present`, !!dict['sat.hamunaptra.title']?.trim());
  t(`${code}: sat.hamunaptra.subtitle present`, !!dict['sat.hamunaptra.subtitle']?.trim());
}

// --- the floor-drop portal out of the clouds ------------------------------
const exterior = read('app/skyscraper/components/Exterior.jsx');
t('SKY_DROP_PORTAL exported (0, -14, r 4.5)',
  /export const SKY_DROP_PORTAL = \{ x: 0, z: -14, r: 4\.5 \};/.test(exterior));
t('drop portal visual: black hole disc + cyan ring + DROP TO THE CITY halo',
  exterior.includes('PORTAL_SkyDrop') && exterior.includes('"DROP TO THE CITY"'));
t('Descend disc wired to the same drop (no camera-only move)',
  exterior.includes('if (onDropToCity) onDropToCity();') && !exterior.includes('e.camera.position.set(0, -476.6, -10)'));
t('NexusEngine walk-on trigger teleports to the city floor',
  engine.includes('SKY_DROP_PORTAL') && engine.includes("playerPos.current.set(SKY_DROP_PORTAL.x, -478.3, SKY_DROP_PORTAL.z);"));
t('the drop is a teleport — no damage call anywhere on the path',
  !/takeDamage/.test(engine) && !/takeDamage/.test(exterior));

// --- the elevator ends ------------------------------------------------------
t('ELEVATOR_MOVING resolves to PUSHING_OUT after the ride',
  engine.includes("if (animState === 'ELEVATOR_MOVING')") && engine.includes("setAnimState('PUSHING_OUT');"));

// --- wall screens level + flush ---------------------------------------------
for (const f of ['Floor1', 'Floor2', 'Floor3']) {
  const src = read(`app/skyscraper/components/${f}.jsx`);
  t(`${f}: screens at y 16, flush to the wall (x ±30.15)`,
    src.includes('[30.15, 16, 0]') && (f === 'Floor3' || src.includes('[-30.15, 16, 0]')));
  t(`${f}: no screen left at the old height`, !src.includes('[29.7, 30, 0]'));
  t(`${f}: warm lanterns + stone bench + neon strip`, src.includes('pointLight') && src.includes('#ffb36b'));
}
const floor1 = read('app/skyscraper/components/Floor1.jsx');
t('Floor1: ceiling video is local, not catbox', floor1.includes('videoUrl="/media/skyscraper/4ab3h5.mp4"') && !floor1.includes('files.catbox.moe'));
t('Floor1: HoloPortal keeps the video looping, no dead iframe',
  !floor1.includes('georgia-aquarium.vercel.app') && !floor1.includes('<iframe'));
const floor2 = read('app/skyscraper/components/Floor2.jsx');
t('Floor2: Portal keeps the video looping, no dead iframe',
  !floor2.includes('valkyries-of-olympus') && !floor2.includes('<iframe'));
const floor3 = read('app/skyscraper/components/Floor3.jsx');
t('Floor3: pillar videos are local, not catbox', !floor3.includes('files.catbox.moe'));

// --- the lightcycle mount is tappable ----------------------------------------
t('MOUNT orb is tappable (pointerEvents auto + onPointerDown)',
  engine.includes("onPointerDown={onMount} style={{ width: '64px'") && engine.includes("pointerEvents: 'auto'") && engine.includes("borderRadius: '50%'"));
t('invisible hit box around the bike', engine.includes('<boxGeometry args={[3, 2.5, 4]} />'));

// --- lighting: no more black void --------------------------------------------
t('ambient light lifted (0.85) + hemisphere added', engine.includes('<ambientLight intensity={0.85} />') && engine.includes('<hemisphereLight'));
t('fog reads as night haze, not a void (0x060a18)', engine.includes('0x060a18'));
t('free-roam camera up is reset level', engine.includes('camera.up.set(0, 1, 0);'));

// --- clouds: self-hosted texture, no drei CDN default -----------------------
// drei's <Clouds> group defaults its texture to rawcdn.githack.com — one
// failed fetch throws inside useTexture and the error boundary kills the
// whole scene (caught by the headless probe: the world showed "Something
// glitched in the hub" with no canvas). The exact same pixels (drei's
// own 256x256 cloud sprite) now ship locally; every <Clouds> names it.
// (The texture prop belongs on <Clouds>, which loads it — a texture prop
// on a <Cloud> child is ignored: Cloud only reads the parent's context.)
for (const f of ['Exterior', 'SkyCycle']) {
  const src = read(`app/skyscraper/components/${f}.jsx`);
  const groups = src.match(/<Clouds[^>]*>/g) || [];
  t(`${f}: every <Clouds> group names the local texture (${groups.length} found)`,
    groups.length > 0 && groups.every((g) => g.includes('texture="/media/skyscraper/cloud.png"')));
  const children = src.match(/<Cloud\s[^>]*?\/>/g) || [];
  t(`${f}: no <Cloud> child carries a (ignored) texture prop`, children.every((c) => !c.includes('texture=')));
  t(`${f}: no drei CDN default anywhere in the file`, !src.includes('rawcdn.githack.com'));
}
const cloudPng = readFileSync('public/media/skyscraper/cloud.png');
t('cloud.png exists locally and is a real PNG (256x256 drei sprite)',
  cloudPng.length > 10000 && cloudPng[0] === 0x89 && cloudPng[1] === 0x50 && cloudPng[2] === 0x4e && cloudPng[3] === 0x47);
t('Hamunaptra wall texture qxqnv5.jpeg exists locally', existsSync('public/media/skyscraper/qxqnv5.jpeg'));

// --- 3D text: self-hosted font, no troika jsdelivr suspend ------------------
// drei <Text> suspends on troika preloadFont, which with no font prop
// resolves glyphs via the unicode-font-resolver on jsdelivr — blocked
// in the sandbox (and any offline/flaky connection), so the whole
// <Suspense fallback={null}> scene never commits: black canvas, no Html
// labels, no MOUNT prompt. The repo already ships DejaVuSans.ttf in
// public/fonts/; every <Text> in the world names it, so preloadFont
// loads locally and nothing phones home for a font.
{
  const textFiles = readdirSync('app/skyscraper/components').filter((f) => f.endsWith('.jsx'));
  let textTotal = 0, textWithFont = 0;
  for (const f of textFiles) {
    const src = read(`app/skyscraper/components/${f}`);
    const tags = src.match(/<Text[\s\S]*?>/g) || [];
    textTotal += tags.length;
    textWithFont += tags.filter((t) => t.includes('font="/fonts/DejaVuSans.ttf"')).length;
  }
  t(`every drei <Text> in the Skyscraper names the local font (${textWithFont}/${textTotal})`,
    textTotal > 0 && textWithFont === textTotal);
}
const dejaVu = readFileSync('public/fonts/DejaVuSans.ttf');
t('DejaVuSans.ttf exists locally and is a real TTF',
  dejaVu.length > 100000 && dejaVu[0] === 0x00 && dejaVu[1] === 0x01 && dejaVu[2] === 0x00 && dejaVu[3] === 0x00);

console.log(`\nskyscraper-fix-round: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
