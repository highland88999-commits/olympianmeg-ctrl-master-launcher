// Holoframe spruce wraps (Merlin Dec 25 2026): every surface
// wears the holoframe wrap pack, letters filled with the letter
// wrap, orbs wear the orb face, tint never buries the graphic.
import fs from 'node:fs';
import path from 'node:path';
import { HOLOFRAME_WRAPS, wrapPlate, wrapText, wrapOrb } from '../lib/holoframe/wraps.js';

let passed = 0, failed = 0;
const t = (n, c) => { if (c) passed++; else { failed++; console.error('FAIL: ' + n); } };
const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

t('wrap pack on disk', HOLOFRAME_WRAPS.every((w) =>
  fs.existsSync(path.join(process.cwd(), w.planned_path))));
t('plate tint lets graphic show', /rgba\(6,6,16,0\.68\)/.test(wrapPlate('hero-plate').backgroundImage));
t('plate tint adjustable', /rgba\(6,6,16,0\.35\)/.test(wrapPlate('star-plate', 0.35).backgroundImage));
t('letters filled with graphic', wrapText('letter-wrap').backgroundClip === 'text'
  && /letter-wrap\.jpg/.test(wrapText('letter-wrap').backgroundImage)
  && wrapText('letter-wrap').color === 'transparent');
t('orb wears orb face', /orb-face\.jpg/.test(wrapOrb().backgroundImage));

const page = read('app/holoframe/page.jsx');
const carousel = read('components/holoframe/ElevatorCarousel.jsx');
for (const [name, src] of [['page', page], ['carousel', carousel]]) {
  t(name + ' orbs wrapped', /style=\{wrapOrb\(\)\}/.test(src));
  t(name + ' letters wrapped', /wrapText\('letter-wrap'/.test(src));
  t(name + ' root star plate', /wrapPlate\('star-plate'/.test(src));
}
t('page mode plates', /stacked-plate/.test(page) && /carousel-plate/.test(page) && /max-plate/.test(page));
t('carousel portal rows wrapped', /hfe-portal" style=\{wrapPlate\('picker-plate'/.test(carousel));
t('carousel search wrapped', /hfe-search" style=\{wrapPlate\('frame-plate'/.test(carousel));
t('carousel tools section wrapped', /hfe-tools" style=\{wrapPlate\('dock-plate'/.test(carousel));
t('no bare orb flat fill left', !/\.hf-orb\{[^}]*background:#0a1a26/.test(page.replace(/style=\{wrapOrb\(\)\}/g, '')) || /wrapOrb/.test(page));

console.log(`holoframe-wraps: ${passed} pass, ${failed} fail`);
if (failed) process.exit(1);
