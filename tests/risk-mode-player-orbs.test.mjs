// Risk player orbs (Merlin Dec 29): player stuff in orbs along
// top, flag/team in orb, turn orb glows, STATS hidden realm,
// info panel top, cards/log panel bottom of list.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const src = readFileSync(new URL('../components/risk-mode/RiskMode.jsx', import.meta.url), 'utf8');
const hud = readFileSync(new URL('../components/vitals/VitalsHud.jsx', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };
ok(hud.includes("'/risk-mode'"), 'STATS hidden in Risk realm');
ok(src.includes('game.players.map((pl)'), 'player orbs row');
ok(src.includes("borderRadius: '50%'"), 'plain circle orbs');
ok(src.includes('pl.flag') && src.includes("objectFit: 'cover'"), 'flag fills orb');
ok(src.includes('boxShadow: isTurn'), 'turn orb glows');
ok(src.includes('ownedBy(game, pl.id).length'), 'tiles in orb label');
ok(!src.includes('panels.players'), 'players panel gone');
ok(src.includes('top: 8,'), 'info panel top of page');
ok(src.indexOf("dockOrb('play'") < src.indexOf('panels.play ?'), 'cards expand below controls');
ok(src.lastIndexOf('panels.log ?') > src.indexOf("dockOrb('log'"), 'log at bottom of list');
ok(src.includes("position: 'absolute', inset: 0"), 'map dominant');
console.log(`risk-mode-player-orbs: ${n} checks pass`);
