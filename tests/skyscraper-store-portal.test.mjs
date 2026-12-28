// Skyscraper Store portal + Midas statue (Merlin Dec 28 2026):
// the gold hoodie statue on the plaza links straight to the
// native /store and reads gold after dark; its platform wears
// the ONE shared Omega platform graphic (Dec 28, later).
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const exterior = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
const catalog = readFileSync(new URL('../lib/textures/catalog.js', import.meta.url), 'utf8');

let n = 0;
const t = (name, cond) => { assert.ok(cond, name); n++; console.log('ok -', name); };

t('statue tap goes to native /store', exterior.includes("window.location.assign('/store')"));
t('statue no longer opens the apparel overlay', !exterior.includes("setActivePlot('APPAREL')"));
t('no external apparel uplink from the plaza', !exterior.includes('olympus-lac'));
t('store platform wears shared Omega graphic', exterior.includes('material={sharedPlatformMat}') && !exterior.includes('platformWrap'));
t('statue still wears hero plate wrap', exterior.includes('plazaWrapMat(PLAZA_PORTALS.store.wrap'));
t('hero plate is a catalog graphic', catalog.includes("id: 'store-hero-plate'") && catalog.includes("file: '/textures/store/hero-plate.jpg'"));
t('hero plate file exists', existsSync(new URL('../public/textures/store/hero-plate.jpg', import.meta.url)));
t('wrap mirrored every edge + emissive glow', exterior.includes('tex.wrapS = THREE.MirroredRepeatWrapping') && exterior.includes('tex.wrapT = THREE.MirroredRepeatWrapping') && exterior.includes('emissiveMap: tex'));
t('Midas statue exists (giant gold hoodie)', exterior.includes('const GiantGoldHoodie') && exterior.includes('name="PORTAL_Hoodie"'));
t('statue reads gold: emissive, not black metal', /hoodieGoldMat = new THREE\.MeshStandardMaterial\(\{[^}]*emissive: "#FFD700", emissiveIntensity: 0\.45, metalness: 0\.55/.test(exterior));
t('statue named MIDAS, halo + map say STORE', exterior.includes('>MIDAS</SignText>') && exterior.includes('text="OLYMPUS STORE"') && exterior.includes('mapName="Olympus Store"'));
t('no new real lights for the statue', (exterior.match(/<pointLight/g) || []).length === 4);

console.log(`skyscraper-store-portal: ${n}/${n} pass`);
