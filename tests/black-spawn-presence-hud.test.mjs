// Dec 22 2026 phone footage guards: black Skyscraper spawn at
// night, online count 0 in-world, controls overlaying Omega
// Comms, jump pill touching MESSAGE/PACK.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('presence heartbeat rides the app-wide SocialLayer poll', () => {
  const s = read('components/social/SocialLayer.jsx');
  assert.match(s, /method: 'POST'[\s\S]{0,200}\/api\/friends\/presence|\/api\/friends\/presence', \{\s*\n\s*method: 'POST'/);
  assert.match(s, /realm: window\.location\.pathname/);
});

test('no stats/messages overlay on Omega Comms', () => {
  assert.match(read('components/vitals/VitalsHud.jsx'), /'\/omega-comms'/);
  assert.match(read('components/social/SocialLayer.jsx'), /pathname !== '\/omega-comms'/);
});

test('jump pill stack clears both orb columns', () => {
  const s = read('app/skyscraper/page.jsx');
  assert.match(s, /calc\(100vw - 172px\)/);
  assert.doesNotMatch(s, /min\(320px, 72vw\)/);
});

test('skyscraper night ambient floor + physical avatar light', () => {
  const s = read('app/skyscraper/components/NexusEngine.jsx');
  assert.match(s, /ambientLight intensity=\{1\.3\}/);
  assert.match(s, /pointLight position=\{\[0, 1\.7, 0\]\}[^>]*intensity=\{16\}/);
  assert.match(s, /fog attach="fog" args=\{\[fogColor, 45, fogFar\]\}/);
});
