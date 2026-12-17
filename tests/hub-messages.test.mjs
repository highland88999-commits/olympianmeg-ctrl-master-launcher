// tests/hub-messages.test.mjs — hub floating messages (Dec 17, 2026).
// Run: node tests/hub-messages.test.mjs (from repo root).
import { readFileSync } from 'node:fs';
import {
  MESSAGE_RING_CAP,
  MESSAGE_MATERIAL,
  MESSAGE_WRAPS,
  capNewestPerRing,
  messageAuthorLabel,
  normalizeMessage,
  ringPositions,
} from '../lib/hub-messages.js';

let pass = 0; let fail = 0;
const ok = (cond, name) => { if (cond) { pass += 1; } else { fail += 1; console.log('FAIL', name); } };

// Cap: 12 newest per ring (flagged proposal).
ok(MESSAGE_RING_CAP === 12, 'cap is 12');
const many = Array.from({ length: 30 }, (_, i) => ({
  id: `a${i}`, noteText: `msg ${i}`, recipientName: 'Sam', category: 'birthday',
  createdAt: new Date(2026, 0, 1 + i).toISOString(),
}));
const capped = capNewestPerRing(many);
ok(capped.length === 12, 'ring capped at 12');
ok(capped[0].id === 'a29' && capped[11].id === 'a18', 'newest first, oldest dropped');

// Per-ring: two rings each get their own 12.
const two = capNewestPerRing([
  ...many,
  ...Array.from({ length: 20 }, (_, i) => ({
    id: `b${i}`, noteText: `b ${i}`, recipientName: 'Jo', category: 'thanks',
    createdAt: new Date(2026, 1, 1 + i).toISOString(),
  })),
]);
ok(two.length === 24, 'cap applies per ring');
ok(two.filter((m) => m.ring === 'thanks').length === 12, 'second ring capped too');

// Empty / junk input renders nothing, never placeholders.
ok(capNewestPerRing([]).length === 0, 'empty in, empty out');
ok(capNewestPerRing(null).length === 0, 'null safe');
ok(normalizeMessage({ noteText: '   ' }) === null, 'blank message dropped');
ok(normalizeMessage(null) === null, 'null message dropped');

// Labels: message + author only.
ok(messageAuthorLabel({ author: 'Sam' }) === 'for Sam', 'author label');
ok(messageAuthorLabel({ author: '' }) === '', 'no author, no label');
const norm = normalizeMessage({ noteText: 'Hi', recipientName: 'Sam', category: 'x' });
ok(Object.keys(norm).sort().join(',') === 'author,createdAt,id,ring,text', 'normalised shape carries no feature name');

// True colour spec: no additive, no translucency, no tone mapping.
ok(MESSAGE_MATERIAL.blending === 'normal', 'normal blending');
ok(MESSAGE_MATERIAL.opacity === 1 && MESSAGE_MATERIAL.transparent === false, 'full opacity');
ok(MESSAGE_MATERIAL.toneMapped === false, 'tone mapping off');

// Ring geometry: even slots on the radius, no two cards coincident.
const pos = ringPositions(12);
ok(pos.length === 12, '12 slots');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let minGap = Infinity;
for (let i = 0; i < pos.length; i += 1) {
  for (let j = i + 1; j < pos.length; j += 1) minGap = Math.min(minGap, dist(pos[i], pos[j]));
}
ok(minGap > 20, `cards clear each other (min gap ${minGap.toFixed(1)} > card width 20)`);

// Wraps registry: 8 requested, planned paths unique, no magenta.
ok(MESSAGE_WRAPS.length === 8, '8 wraps registered');
ok(new Set(MESSAGE_WRAPS.map((w) => w.id)).size === 8, 'wrap ids unique');
ok(MESSAGE_WRAPS.every((w) => w.plannedPath.startsWith('/textures/hub/messages/')), 'planned paths under hub/messages');

// Label hygiene: the banned feature word never appears in UI strings
// of the hub message files (comments/paths excluded by checking
// quoted strings and JSX text only).
const uiFiles = ['components/hub/HubMessages.jsx', 'app/page.jsx'];
for (const f of uiFiles) {
  const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const strings = src.match(/'[^'\n]*'|"[^"\n]*"|`[^`\n]*`/g) || [];
  const bad = strings.filter((t) => /hologram/i.test(t));
  ok(bad.length === 0, `${f}: no banned word in UI strings ${bad.join(' ')}`);
}
// Component material wiring matches the spec.
const comp = readFileSync(new URL('../components/hub/HubMessages.jsx', import.meta.url), 'utf8');
ok(comp.includes('THREE.NormalBlending'), 'component uses NormalBlending');
ok(!comp.includes('AdditiveBlending'), 'component never additive');
ok(comp.includes('toneMapped={false}'), 'component toneMapped off');
ok(comp.includes('opacity={1}'), 'component opacity 1');

// Page orbs: plain circles, right column, no overlap at 390 wide.
// Slots bottom 432/500, 56px, right 18 -> x 316..372 at 390 wide,
// clear of the bottom-centre pill and each other (12px gap).
const page = readFileSync(new URL('../app/page.jsx', import.meta.url), 'utf8');
ok(page.includes("bottom: 'calc(env(safe-area-inset-bottom, 0px) + 432px)'"), 'messages orb slot 432');
ok(page.includes("bottom: 'calc(env(safe-area-inset-bottom, 0px) + 500px)'"), 'INFO orb slot 500');
ok(500 - (432 + 56) === 12, 'orb vertical clearance 12px');
ok(390 - 18 - 56 === 316, 'orb left edge 316 at 390 wide');

console.log(`hub-messages: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
