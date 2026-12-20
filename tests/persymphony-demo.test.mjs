import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_SHOW, demoEmbedUrl, demoTicket } from '../lib/persymphony/demo-show.js';

test('demo show is labelled demo, free, credited CC', () => {
  assert.equal(DEMO_SHOW.demo, true);
  assert.equal(DEMO_SHOW.priceCents, 0);
  assert.match(DEMO_SHOW.label, /DEMO/);
  assert.match(DEMO_SHOW.label, /not a live artist/);
  assert.match(DEMO_SHOW.licence, /Creative Commons/);
  assert.ok(DEMO_SHOW.author.length > 0);
  assert.match(DEMO_SHOW.sourceUrl, /youtube\.com\/watch\?v=IJoyXcdJZbc/);
});
test('embed is youtube-nocookie, never rehosted', () => {
  const u = demoEmbedUrl({ autoplay: true });
  assert.match(u, /^https:\/\/www\.youtube-nocookie\.com\/embed\/IJoyXcdJZbc\?/);
  assert.match(u, /autoplay=1/);
  assert.match(demoEmbedUrl(), /playsinline=1/);
});
test('free demo ticket', () => {
  const t = demoTicket();
  assert.equal(t.priceCents, 0);
  assert.equal(t.demo, true);
});
