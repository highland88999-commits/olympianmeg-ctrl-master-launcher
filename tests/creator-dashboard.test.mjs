// Creator Studio dashboard helpers + wrap registry.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CREATOR_STEPS, fmtCents, parsePriceInput, summarizeCreations } from '../lib/creator/dashboard.js';
import { CREATOR_WRAPS, creatorWrap, wrapBackground } from '../lib/creator/wraps.js';

describe('creator dashboard', () => {
  it('formats cents with sign and padding', () => {
    assert.equal(fmtCents(0), '$0.00');
    assert.equal(fmtCents(5), '$0.05');
    assert.equal(fmtCents(123456), '$1234.56');
    assert.equal(fmtCents(-250), '$-2.50');
    assert.equal(fmtCents('nope'), '$0.00');
  });

  it('parses prices and rejects empty / under-floor input', () => {
    assert.deepEqual(parsePriceInput('12.50'), { ok: true, cents: 1250, error: null });
    assert.equal(parsePriceInput('').ok, false);
    assert.equal(parsePriceInput('0').ok, false);
    assert.equal(parsePriceInput('0.50').ok, false);
    assert.equal(parsePriceInput('abc').ok, false);
    assert.equal(parsePriceInput('2000000').ok, false);
  });

  it('summarizes creations with honest cap scope', () => {
    const rows = [
      { category: 'world', is_listed: false },
      { category: 'world', is_listed: true },
      { category: 'weapon', is_listed: true },
      { is_listed: false },
    ];
    const s = summarizeCreations(rows, 100);
    assert.equal(s.shown, 4);
    assert.equal(s.capped, false);
    assert.equal(s.worlds, 2);
    assert.equal(s.inAuction, 2);
    assert.deepEqual(s.categories[0], { category: 'world', count: 2 });
    assert.equal(summarizeCreations(rows, 4).capped, true);
    assert.deepEqual(summarizeCreations(null, 100).shown, 0);
  });

  it('steps point at real routes in order', () => {
    assert.deepEqual(CREATOR_STEPS.map((s) => s.n), [1, 2, 3, 4]);
    assert.deepEqual(
      CREATOR_STEPS.map((s) => s.href),
      ['/world-engine', '/profile', '/auction-house', '/wallet']
    );
  });
});

describe('creator wraps registry', () => {
  it('has 12 unique wraps with planned paths and no magenta', () => {
    assert.equal(CREATOR_WRAPS.length, 12);
    assert.equal(new Set(CREATOR_WRAPS.map((w) => w.id)).size, 12);
    for (const w of CREATOR_WRAPS) {
      assert.match(w.planned_path, /^public\/textures\/creator\/[a-z-]+\.jpg$/);
      assert.ok(!/magenta/i.test(w.prompt.replace(/no magenta/i, '')));
      assert.ok(w.fallback_base && w.surface && w.size);
    }
  });

  it('resolves backgrounds and unknown ids', () => {
    assert.equal(creatorWrap('studio-hero').id, 'studio-hero');
    assert.equal(creatorWrap('nope'), null);
    assert.match(wrapBackground('earnings-panel').backgroundImage, /textures\/creator\/earnings-panel\.jpg/);
    assert.deepEqual(wrapBackground('nope'), {});
  });
});
