
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JOURNAL_WRAPS, journalWrap, wrapBackground } from '../lib/journal/wraps.js';
describe('journal graphics registry', () => {
  it('every wrap has path/size/prompt/fallback', () => {
    for (const w of JOURNAL_WRAPS) {
      assert.ok(w.planned_path.startsWith('public/textures/journal/'), w.id);
      assert.ok(/^\d+x\d+$/.test(w.size), w.id);
      assert.ok(w.prompt.length > 20 && w.fallback_base && w.fallback_accent, w.id);
    }
  });
  it('lookup + background fallback', () => {
    assert.ok(journalWrap('cover-omega-gold'));
    assert.equal(journalWrap('nope'), null);
    assert.ok(wrapBackground('parchment-classic').backgroundImage.includes('textures/journal/parchment-classic.jpg'));
  });
});
