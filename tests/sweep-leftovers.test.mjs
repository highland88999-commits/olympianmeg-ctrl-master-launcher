// All-links sweep leftovers (Dec 20, 2026): round 3 last.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('radio key bump: everyone minimized once, preference after respected', () => {
  const s = read('../components/radio/RadioProvider.jsx');
  assert.match(s, /nexus\.radio\.minimized\.v2/);
  assert.doesNotMatch(s, /'nexus\.radio\.minimized'/);
  assert.match(s, /readLS\(LS_MINIMIZED, true\)/);
  assert.match(s, /setItem\(LS_MINIMIZED, minimized \? '1' : '0'\)/);
});

test('ui/Button primitive is a circle orb, never rectangle', () => {
  const s = read('../components/ui/Button.jsx');
  assert.match(s, /rounded-full/);
  assert.match(s, /h-14 w-14/);
  assert.doesNotMatch(s, /rounded-\[10px\]/);
});

test('per-realm controls clear master orb band bottom 96-152', () => {
  assert.match(read('../app/heaven/page.jsx'), /bottom-44 right-5/);
  assert.match(read('../components/earth2/Earth2World.jsx'), /bottom: 168, right: 12/);
  assert.match(read('../app/hamunaptra/page.jsx'), /bottom: 262, right: 16/);
  assert.match(read('../app/jupiter-2/page.jsx'), /bottom: 168/);
  assert.match(read('../app/mars-2/page.jsx'), /paddingRight: 92/);
});

test('rectangle leftovers converted to orbs', () => {
  for (const p of ['../app/compass/page.jsx', '../app/weather/page.jsx', '../app/liquid-gold/page.jsx']) {
    assert.match(read(p), /OrbButton/, p);
  }
  assert.doesNotMatch(read('../app/weather/page.jsx'), /rounded-lg bg-sky-500/);
  assert.doesNotMatch(read('../app/liquid-gold/page.jsx'), /HOLD TO POUR<\/button>/);
  assert.match(read('../app/olympus-eclipse/page.jsx'), /border-radius:50%/);
  assert.match(read('../app/tornado/page.jsx'), /borderRadius: "50%"/);
  const e2 = read('../components/earth2/Earth2World.jsx');
  assert.match(e2, /aria-label="Leave the planet"/);
  assert.doesNotMatch(e2, /✕ Leave the planet/);
});

test('scroll clearance under master orb + picker padding', () => {
  assert.match(read('../app/globals.css'), /padding-bottom: calc\(11rem/);
  assert.match(read('../app/hockey/page.jsx'), /190px/);
  assert.match(read('../app/soccer/page.jsx'), /paddingBottom: 190/);
});
