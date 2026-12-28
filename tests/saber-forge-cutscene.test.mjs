// Enhanced longer Saber Forge cutscene (Merlin Dec 27 2026 21:37 CST):
// crossed sabers -> lit 12s Death Star cutscene -> native /saber-forge.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { SABER_CUTSCENE_MS, SABER_FORGE_ROUTE, cutsceneAt } from '../lib/skyscraper/saber-forge-cutscene.js';
const exterior = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
const scene = readFileSync(new URL('../app/skyscraper/components/DeathStarScene.jsx', import.meta.url), 'utf8');
let n = 0; const t = (name, cond) => { assert.ok(cond, name); n++; console.log('ok -', name); };
t('cutscene is longer (12s)', SABER_CUTSCENE_MS === 12000);
t('destination is native forge', SABER_FORGE_ROUTE === '/saber-forge');
t('phases in order', ['approach','charge','clash','ignition','arrival'].every((p,i)=>cutsceneAt([0,3000,6000,8500,10500][i]).phase===p));
t('camera approaches then pulls', cutsceneAt(0).cameraRadius > cutsceneAt(8500).cameraRadius && cutsceneAt(12000).cameraRadius > cutsceneAt(10500).cameraRadius);
t('dish charges, beam fires, flash ends', cutsceneAt(6000).dishCharge===1 && cutsceneAt(10500).beam===1 && cutsceneAt(12000).flash===1 && cutsceneAt(12000).done);
t('sabers clash mid-cutscene', cutsceneAt(7000).sabersIn===1 && cutsceneAt(7000).clash>0.9);
t('tap opens cutscene, not company/direct', exterior.includes("setActivePlot('SABER_FORGE_CUTSCENE')") && !/swasabers|SWA_SABERS/i.test(exterior+page+scene));
t('page ends cutscene at native forge, cancel returns', page.includes("<DeathStarScene onComplete={() => window.location.assign('/saber-forge')} onCancel={() => setActivePlot(null)} />"));
t('scene lit: galaxy backdrop, no network Environment', scene.includes('/art/star-wars/galaxy.jpg') && !scene.includes('preset=') && scene.includes('ambientLight intensity={0.85}'));
t('scene has skip/return circle orbs + captions', scene.includes('>SKIP</button>') && scene.includes('>RETURN</button>') && scene.includes('borderRadius: "50%"') && scene.includes('state.caption'));
console.log(`saber-forge-cutscene: ${n}/${n} pass`);
