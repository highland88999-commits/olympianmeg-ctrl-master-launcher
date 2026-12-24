// Hawkins everything wrapped (Merlin Dec 24 2026: "Once you have
// fixed it, make sure it's got everything wrapped and such").
// Pins: register files exist, mirrored in every edge, no bare flat
// mesh materials in engine/loader (glow sprites, the canvas sign,
// points and the lightning line are light, not surface), GLB cast
// dressed in wraps with box-projected UVs, menu/HUD letters filled
// with the graphic itself.
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let pass = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); pass++; };

const wraps = read('lib/hawkins/wraps.js');
const engine = read('app/hawkins/engine.js');
const loader = read('lib/hawkins/loader.js');
const page = read('app/hawkins/page.jsx');
const models = read('lib/hawkins/models.js');

// Register: every wrap file exists on disk.
const files = [...wraps.matchAll(/'(\/textures\/[^']+)'/g)].map((m) => m[1]);
ok(files.length >= 30, `register carries the surfaces (${files.length} refs)`);
for (const f of new Set(files)) {
  ok(fs.existsSync(path.join(ROOT, 'public', f)), `wrap on disk: ${f}`);
}
// Mirrored in every edge + emissive wrap so it reads in the dark.
ok(wraps.includes('MirroredRepeatWrapping'), 'mirrored repeat');
ok(wraps.includes('emissiveMap'), 'wrap is its own emissive map');

// No bare flat mesh materials outside the register helpers.
// Exempt: SpriteMaterial/PointsMaterial (glow map), the canvas sign
// (letters pattern-filled from the blood wrap), LineBasicMaterial
// (lightning is light).
for (const [name, src] of [['engine', engine], ['loader', loader]]) {
  const bare = [...src.matchAll(/new THREE\.(MeshStandardMaterial|MeshBasicMaterial|MeshLambertMaterial|MeshPhongMaterial)\(\{([^}]*)\}\)/g)]
    .filter((m) => !m[2].includes('map:'));
  ok(bare.length === 0, `${name}: zero bare mesh materials (found ${bare.length})`);
}
ok(engine.includes('hawkinsWrapMaterial(HAWKINS_WRAPS.ground'), 'ground wrapped');
ok(engine.includes('hawkinsWrapMaterial(HAWKINS_WRAPS.upsideGround'), 'upside ground wrapped');
ok(engine.includes('hawkinsWrapMaterial(HAWKINS_WRAPS.road'), 'road wrapped');
ok(engine.includes('hawkinsWrapBasic(HAWKINS_WRAPS.sky'), 'sky dome wrapped');
ok(engine.includes('hawkinsWrapBasic(HAWKINS_WRAPS.portal'), 'portal wrapped');
ok(engine.includes('hawkinsWrapMaterial(HAWKINS_WRAPS.house'), 'houses wrapped');
ok(engine.includes('createPattern(img'), 'sign letters filled with the graphic');
ok(!engine.includes('color: 0x0a0a0a'), 'no near-black bare surfaces left');

// GLB cast: every manifest id has a character wrap; loader dresses
// with it and box-projects UVs (exports carry none).
const ids = [...models.matchAll(/\{ id: '([^']+)'/g)].map((m) => m[1]);
ok(ids.length === 8, 'eight manifest models');
for (const id of ids) {
  ok(wraps.includes(`${id.includes('-') ? `'${id}'` : id}: '/textures/`),
    `character wrap for ${id}`);
}
ok(loader.includes('HAWKINS_CHARACTER_WRAPS[entry.id]'), 'loader dresses in wrap');
ok(loader.includes('ensureWrapUVs(o.geometry)'), 'loader box-projects UVs');
ok(wraps.includes('export function ensureWrapUVs'), 'UV projection exported');

// Menu + HUD: surfaces panel-wrapped, letters graphic-filled.
ok(page.includes('letterFill(HW.blood)'), 'title letters blood-filled');
ok(page.includes('panelWrap(HW.vines'), 'menu background vine-wrapped');
ok(page.includes('panelWrap(HW.ash'), 'HUD panels ash-wrapped');
ok(page.includes("backgroundClip: 'text'"), 'letter fill law');
ok(!page.includes("background: 'radial-gradient(circle, #1a0000"), 'old flat menu gradient gone');

console.log(`hawkins-wraps PASS ${pass}`);
