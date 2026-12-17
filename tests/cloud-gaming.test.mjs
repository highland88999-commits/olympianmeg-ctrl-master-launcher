// tests/cloud-gaming.test.mjs — external cloud-gaming platforms:
// finder ranking, honest speed-test math, data hygiene (no prices,
// no Olympus games), wrap registry. Run: node tests/cloud-gaming.test.mjs
import { readFileSync } from 'node:fs';
import {
  PLATFORMS,
  rankPlatforms,
  mbpsFrom,
  median,
  speedVerdict,
  formatMbps,
  CONTROLLER_GUIDES,
} from '../lib/cloud-gaming/platforms.js';
import { CLOUD_GAMING_WRAPS, wrapStyle, wrapPath } from '../lib/cloud-gaming/wraps.js';

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass += 1; } else { fail += 1; console.error(`FAIL: ${name}`); }
}

// Data: 5 external platforms, https, no invented prices anywhere.
check('five platforms', PLATFORMS.length === 5);
check('all https external', PLATFORMS.every((p) => p.url.startsWith('https://')));
check('no price figures in data', !/\$\s?\d|€\s?\d|£\s?\d/.test(JSON.stringify(PLATFORMS)));
check('unique ids', new Set(PLATFORMS.map((p) => p.id)).size === PLATFORMS.length);
check('every platform has a wrap', PLATFORMS.every((p) => CLOUD_GAMING_WRAPS[p.wrap]));

// Page source: Play Here / Olympus games section is gone.
const page = readFileSync(new URL('../app/cloud-gaming/page.jsx', import.meta.url), 'utf8');
const client = readFileSync(new URL('../app/cloud-gaming/CloudGamingClient.jsx', import.meta.url), 'utf8');
check('no Play here section', !/Play here/i.test(page + client));
check('no featured Olympus games', !/FEATURED_KEYS|SATELLITES|neon-void/.test(page + client));
check('launch orbs are circles', /rounded-full/.test(client));
check('external links safe', /rel="noopener noreferrer"/.test(client));
check('speed labelled estimate', /estimate/i.test(client));
const lib = readFileSync(new URL('../lib/cloud-gaming/platforms.js', import.meta.url), 'utf8');
check('check-site price note', /Check the site/.test(lib) && /PRICE_NOTE/.test(client));

// Finder.
const gp = rankPlatforms({ subscription: 'game-pass', device: 'phone' });
check('game pass + phone -> Xbox first', gp[0].platform.id === 'xbox-cloud');
check('ps-plus sunk on phone', gp[gp.length - 1].platform.id === 'ps-plus');
check('ps-plus reason said aloud', gp[gp.length - 1].reasons.some((r) => /Does not stream/.test(r)));
const free = rankPlatforms({ subscription: 'none' });
check('nothing yet -> free tier first', free[0].platform.id === 'geforce-now' && free[0].platform.freeStart);
const own = rankPlatforms({ subscription: 'own-pc-games', device: 'computer' });
check('own pc games -> bring-your-own top two',
  own.slice(0, 2).every((r) => r.platform.model === 'Bring your own games'));
const game = rankPlatforms({ game: 'fortnite' });
check('fortnite matches listed platforms',
  game.filter((r) => r.score >= 30).length === 3);
const consoleRank = rankPlatforms({ subscription: 'ps-plus', device: 'console' });
check('ps-plus + console -> PS first', consoleRank[0].platform.id === 'ps-plus');
const none = rankPlatforms({});
check('empty criteria keeps all five', none.length === 5 && none.every((r) => r.score === 0));

// Speed math: 1,000,000 bytes in 1000 ms = 8 Mbps exactly.
check('mbps exact', mbpsFrom(1_000_000, 1000) === 8);
check('mbps half second doubles', mbpsFrom(1_000_000, 500) === 16);
check('mbps rejects zero time', mbpsFrom(1000, 0) === null);
check('mbps rejects empty', mbpsFrom(0, 100) === null);
check('mbps rejects NaN', mbpsFrom(NaN, 100) === null);
check('median odd', median([30, 10, 20]) === 20);
check('median even', median([10, 20]) === 15);
check('median empty', median([]) === null);
check('verdict bands',
  /struggle/.test(speedVerdict(5).label) &&
  /lower/.test(speedVerdict(15).label) &&
  /Comfortable/.test(speedVerdict(30).label) &&
  /Plenty/.test(speedVerdict(80).label) &&
  /No result/.test(speedVerdict(null).label));
check('format mbps', formatMbps(8.04) === '8.0' && formatMbps(123.6) === '124' && formatMbps(NaN) === '—');

// Controller guides cover phone/computer/TV with real steps.
check('four guides', CONTROLLER_GUIDES.length === 4);
check('guides have steps', CONTROLLER_GUIDES.every((g) => g.steps.length >= 4));

// Wraps: 12 surfaces, no magenta, delivery paths fixed.
const wraps = Object.entries(CLOUD_GAMING_WRAPS);
check('12 wraps', wraps.length === 12);
check('no magenta fallback', wraps.every(([, w]) => !/ff00ff|magenta/i.test(w.fallback)));
check('wrap paths', wraps.every(([id, w]) => w.path === `/textures/cloud-gaming/${id}.jpg`));
check('wrapStyle layers art', /url\(\/textures\/cloud-gaming\/cg-hero-backdrop\.jpg\)/.test(wrapStyle('cg-hero-backdrop').backgroundImage));
check('wrapPath', wrapPath('cg-xbox-card') === '/textures/cloud-gaming/cg-xbox-card.jpg');

console.log(`cloud-gaming: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
