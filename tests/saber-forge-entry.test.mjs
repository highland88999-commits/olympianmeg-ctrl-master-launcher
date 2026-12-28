// Crossed-sabers entry (Merlin Dec 27 2026): the two crossed lightsabers in
// Skyscraper Exterior used to open the external lightsaber-company uplink
// (DeathStar scene -> swasabers.com affiliate portal). They now take users
// straight to our native saber forge at /saber-forge.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const exterior = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');

let n = 0;
const t = (name, cond) => { assert.ok(cond, name); n++; console.log('ok -', name); };

t('crossed red/blue saber node still present', exterior.includes('PORTAL_SaberRed') && exterior.includes('PORTAL_SaberBlue'));
t('node renamed SaberForgeNode with SABER FORGE halo',
  exterior.includes('const SaberForgeNode') && exterior.includes('text="SABER FORGE"'));
t('tap opens cutscene ending at native /saber-forge',
  exterior.includes("setActivePlot('SABER_FORGE_CUTSCENE')") && page.includes("window.location.assign('/saber-forge')"));
t('plot/map label is Saber Forge', exterior.includes('name="SaberForge" mapName="Saber Forge"'));
t('no external company destination left in Exterior', !/swasabers|SWA_SABERS|SwaSabers/i.test(exterior));
t('page has no company portal left', !/swasabers|SWA_SABERS/.test(page));

console.log(`saber-forge-entry: ${n}/${n} pass`);
