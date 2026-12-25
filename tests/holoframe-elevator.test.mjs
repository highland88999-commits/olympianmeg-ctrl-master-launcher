// Holoframe elevator carousel (Merlin Dec 25 2026): god
// planets vertical carousel data, every directory program
// reachable, tools pick, cap 8 frames, Ares owner portal
// only for a server-verified owner session.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ELEVATOR_GODS, ELEVATOR_PORTAL_COUNT, portalsForGod, searchElevator, ARES_OWNER_PORTAL }
  from '../lib/holoframe/elevator.js';
import { REALM_FLOOR_COUNT } from '../lib/skyscraper/realm-floors.js';

const require = createRequire(import.meta.url);
const R = require('../lib/tools/registry.js');
let passed = 0, failed = 0;
const t = (n, c) => { if (c) passed++; else { failed++; console.error('FAIL: ' + n); } };

t('24 god planets', ELEVATOR_GODS.length === 24);
t('every directory program reachable', ELEVATOR_PORTAL_COUNT === REALM_FLOOR_COUNT && ELEVATOR_PORTAL_COUNT > 0);
t('planet wraps on disk', ELEVATOR_GODS.every((g) =>
  fs.existsSync(path.join(process.cwd(), 'public', g.planet))));
t('sun graphic per god', ELEVATOR_GODS.every((g) => g.sun && g.sun.file &&
  fs.existsSync(path.join(process.cwd(), 'public', g.sun.file))));
t('9 sun types across gods', new Set(ELEVATOR_GODS.map((g) => g.sun.solarId)).size === 9);
t('routes unique', new Set(ELEVATOR_GODS.flatMap((g) => g.portals.map((p) => p.route))).size === ELEVATOR_PORTAL_COUNT);
t('ares portal hidden without owner', !portalsForGod('Ares').some((p) => p.route === '/ares' && p.ownerOnly));
t('ares portal shown for owner first', portalsForGod('Ares', { owner: true })[0] === ARES_OWNER_PORTAL);
t('owner portal only on ares', ELEVATOR_GODS.filter((g) => g.god !== 'Ares')
  .every((g) => !portalsForGod(g.god, { owner: true }).some((p) => p.ownerOnly)));
t('search finds programs', searchElevator('kombat').some((p) => p.route === '/kombat'));
t('search hides owner portal', !searchElevator('ares console').some((p) => p.ownerOnly));
t('search shows owner portal to owner', searchElevator('ares console', { owner: true }).some((p) => p.ownerOnly));

t('cap 8 frames', (() => { let l = [R.makeMonitor('elevator')];
  for (let i = 0; i < 12; i++) l = R.addMonitor(l, 'elevator'); return l.length === 8; })());
t('new frame born elevator', R.makeMonitor('elevator').tool === 'elevator');
t('frame opens any route', (() => { const l = R.setMonitorRoute([R.makeMonitor('elevator')], R.makeMonitor('elevator').id, '/kombat', 'Kombat');
  return l.length === 1; })());
t('route pick sticks', (() => { const m = R.makeMonitor('elevator');
  const l = R.setMonitorRoute([m], m.id, '/atlantis', 'Atlantis');
  return l[0].route === '/atlantis' && l[0].name === 'Atlantis'; })());
t('bad routes refused', R.cleanRoute('https://evil.example') === null
  && R.cleanRoute('//evil') === null && R.cleanRoute('/a/../b') === null
  && R.cleanRoute('/kombat') === '/kombat');
t('sanitize keeps route, drops junk', (() => {
  const l = R.sanitizeMonitors([{ id: 'a', tool: 'elevator', route: '/music', name: 'Music' },
    { id: 'b', tool: 'bad', route: 'https://evil.example' }]);
  return l[0].route === '/music' && l[1].route === null && l[1].tool === 'elevator'; })());
t('tools section still there', R.MONITOR_TOOLS.some((x) => x.key === 'shell')
  && R.MONITOR_TOOLS[0].key === 'elevator');

const page = fs.readFileSync('app/holoframe/page.jsx', 'utf8');
const carousel = fs.readFileSync('components/holoframe/ElevatorCarousel.jsx', 'utf8');
const api = fs.readFileSync('app/api/holoframe/ares-portal/route.js', 'utf8');
t('carousel injected in frame + picker', (page.match(/<ElevatorCarousel/g) || []).length === 2);
t('new frame opens elevator', page.includes("addMonitor(monitors, 'elevator')"));
t('floor directory title', carousel.includes('FLOOR DIRECTORY'));
t('vertical carousel neighbours', carousel.includes('hfe-neighbour') && carousel.includes('Prev planet'));
t('tools section in carousel', carousel.includes('Tools — or open a tool in this frame'));
t('api verifies supabase session server-side', api.includes('verifyOwnerSession'));
t('no placeholder copy', !/coming soon|under construction/i.test(page + carousel));

console.log(`holoframe-elevator: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
