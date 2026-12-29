// Risk Mode board space (Merlin, Dec 29 2026 footage): the
// map was an unreadable strip because header/player/info/play
// panels docked in flow and ate the screen. Board is now
// full-screen; every panel starts collapsed to an edge orb.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const src = readFileSync(
  new URL('../components/risk-mode/RiskMode.jsx', import.meta.url), 'utf8');
let n = 0;
const ok = (cond, msg) => { assert(cond, msg); n += 1; };

// Panels collapsed by default in game.
ok(src.includes('{ players: false, info: false, play: false, log: false }'),
  'all panels start collapsed');
// Board full-screen behind orbs, not a flex strip.
ok(src.includes("position: 'absolute', inset: 0"),
  'board fills the screen');
ok(!src.includes("flex: '1 1 auto', minHeight: 0"),
  'no in-flow board strip');
// Edge orbs sit below fixed STATS/mail, clear of them.
ok(src.includes('var(--olympus-stats-bottom, 124px) + 6px'),
  'top orbs below STATS');
ok(src.includes("padding: '0 10px 0 70px'"), 'top orbs clear mail orb');
// Expanded panels overlay + tap-dismiss, capped height.
ok(src.includes("maxHeight: '34dvh'"), 'expanded panels capped');
ok(src.includes("onClick={() => togglePanel('info')}"), 'info tap-dismisses');
ok(src.includes("onClick={() => togglePanel('players')}"),
  'players tap-dismisses');
// Phase controls always reachable collapsed: place/dice/end.
ok(src.includes("dockOrb('play', 'CARDS')"), 'cards orb');
ok((src.match(/END TURN/g) || []).length === 1, 'one END TURN');
// Compact one-line instruction, tap opens INFO.
ok(src.includes('armies${myTurn'), 'compact hint line');
ok(src.includes('aria-label="Expand info panel"'), 'hint opens info');
// No old panel heights squeezing the board.
ok(!src.includes("maxHeight: '20dvh'") && !src.includes("maxHeight: '38dvh'"),
  'old docked panel caps gone');

console.log(`risk-mode-board-space: ${n} checks pass`);
