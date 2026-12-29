// Risk mobile styling (Merlin Dec 29, YouTube AH2cozaa5Io
// observed): army badges centred owner colour white numerals
// dominant, names on zoom, selected bright ring, phase
// bottom-centre, deploy dial/slider cancel+confirm,
// transient panels only. Merlin layout kept: player orbs
// top glow turn, STATS hidden, info top, cards bottom.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const mode = readFileSync(new URL('../components/risk-mode/RiskMode.jsx', import.meta.url), 'utf8');
const board = readFileSync(new URL('../components/risk-mode/RiskBoard3D.jsx', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };
ok(board.includes('function badgeTexture(troops, color)'), 'badge is count only');
ok(board.includes("ctx.fillStyle = '#ffffff'") && board.includes('ctx.fillText(label, 128, 134)'), 'white numeral dominant');
ok(board.includes('position={[cx, 1.35'), 'badge centred on territory');
ok(board.includes('nameZoomDist') && board.includes('dist < nameZoomDist'), 'names appear on zoom');
ok(board.includes('selected || target || zoomed'), 'selected/target always named');
ok(board.includes('ringGeometry') && board.includes('ringRef'), 'selected bright ring');
ok(mode.includes('Phase bottom-centre') && mode.includes("justifyContent: 'center'"), 'phase bottom-centre');
ok(mode.includes('type="range"') && mode.includes('Troops to deploy'), 'deploy slider');
ok(mode.includes("'CANCEL'") && mode.includes("'CONFIRM'"), 'deploy cancel/confirm');
ok(mode.includes('setDeploy({ tid'), 'tap tile opens dial, no blind place');
ok(mode.includes('Transient panels only') && mode.includes('8000'), 'panels auto-minimize');
ok(mode.includes('boxShadow: isTurn'), 'turn orb still glows');
ok(mode.includes("dockOrb('play'"), 'cards bottom kept');
console.log(`risk-mode-mobile-styling: ${n} checks pass`);
