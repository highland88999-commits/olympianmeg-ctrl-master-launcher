import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NEXUS_WHEEL, WHEEL_LAYOUT, wheelPoint, adjacentGap } from '../lib/skyscraper/nexus-wheel.js';

test('wheel curates 12 predominant apps incl Hub, Trifold, Auction House', () => {
  assert.equal(NEXUS_WHEEL.length, 12);
  const routes = NEXUS_WHEEL.map((i) => i.route);
  for (const r of ['/hub', '/trifold', '/auction-house', '/store', '/wallet', '/agora', '/music', '/alexandria', '/persymphony', '/housing', '/oracle', '/world-engine'])
    assert.ok(routes.includes(r), r);
  assert.equal(new Set(routes).size, 12);
});

test('exactly half paid, every disc labelled exact price or FREE', () => {
  assert.equal(NEXUS_WHEEL.filter((i) => i.paid).length, 6);
  assert.equal(NEXUS_WHEEL.filter((i) => !i.paid).length, 6);
  for (const i of NEXUS_WHEEL) {
    assert.ok(i.price.length > 3, i.name);
    if (!i.paid) assert.match(i.price, /^FREE/);
    else assert.match(i.price, /\$|PAID/);
  }
  assert.match(NEXUS_WHEEL.find((i) => i.route === '/trifold').price, /\$5\.99\/mo/);
});

test('every wheel route exists as an app page', () => {
  for (const i of NEXUS_WHEEL) {
    const dir = new URL(`../app${i.route}/`, import.meta.url);
    const pages = fs.readdirSync(dir).filter((f) => /^page\.(jsx|tsx|js)$/.test(f));
    assert.ok(pages.length > 0, i.route);
  }
});

test('geometry: discs never touch, wheel fits 390px phone', () => {
  assert.ok(adjacentGap() > 0, `gap ${adjacentGap()}`);
  const extent = WHEEL_LAYOUT.radius + WHEEL_LAYOUT.labelWidth / 2;
  assert.ok(extent * 2 <= 390, `extent ${extent * 2}`);
  for (let i = 0; i < 12; i++) {
    const p = wheelPoint(i);
    assert.ok(Math.abs(Math.hypot(p.x, p.y) - WHEEL_LAYOUT.radius) < 0.001);
  }
});

test('labels full, no ellipsis truncation in component', () => {
  const src = fs.readFileSync(new URL('../app/skyscraper/components/RadialMenu.jsx', import.meta.url), 'utf8');
  assert.ok(!src.includes('textOverflow'));
  assert.ok(src.includes('item.name') && src.includes('item.price'));
  assert.ok(!src.includes('vercel.app'), 'no external placeholder portals');
});
