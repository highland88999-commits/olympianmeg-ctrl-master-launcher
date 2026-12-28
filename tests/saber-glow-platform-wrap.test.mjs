// Crossed-saber glow + platform wrap (Merlin Dec 27 2026 21:34 CST):
// red/blue glow sheaths around the crossed sabers, and the platform
// under them wrapped in a Star Wars space graphic (house galaxy art).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const exterior = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');

let n = 0;
const t = (name, cond) => { assert.ok(cond, name); n++; console.log('ok -', name); };

t('red glow inner+outer sheaths', exterior.includes('saberRedInnerMat') && exterior.includes('saberRedOuterMat'));
t('blue glow inner+outer sheaths', exterior.includes('saberBlueInnerMat') && exterior.includes('saberBlueOuterMat'));
t('glow is additive, no depth write', exterior.includes('AdditiveBlending') && exterior.includes('depthWrite: false'));
t('white-hot cores keep portal names', exterior.includes('name="PORTAL_SaberRed"') && exterior.includes('name="PORTAL_SaberBlue"') && exterior.includes('saberCoreMat'));
t('glow breathes on the clock', /useFrame\(\(\{ clock, camera \}\)/.test(exterior) && exterior.includes('saberRedInnerMat.opacity'));
t('no new real lights for the glow', !exterior.slice(exterior.indexOf('const SaberForgeNode'), exterior.indexOf("SaberForgeNode.displayName")).includes('pointLight'));
t('platform wrap opt-in on Plot, default slab', exterior.includes('platformWrap = null') && exterior.includes('if (!platformWrap) return slabMaterial'));
t('saber platform wears galaxy space graphic', exterior.includes('platformWrap="/art/star-wars/galaxy.jpg"'));
t('saber + store plots are wrapped', (exterior.match(/platformWrap="/g) || []).length === 2);
t('wrap mirrored every edge + emissive', exterior.includes('tex.wrapS = THREE.MirroredRepeatWrapping') && exterior.includes('emissiveMap: tex'));
// Entry moved to the cutscene in page.jsx (Dec 27); the stale
// Exterior-only check failed on the base tree — assert the
// native route where it actually lives now.
const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
t('entry still goes to native saber forge', page.includes("window.location.assign('/saber-forge')"));

console.log(`saber-glow-platform-wrap: ${n}/${n} pass`);
