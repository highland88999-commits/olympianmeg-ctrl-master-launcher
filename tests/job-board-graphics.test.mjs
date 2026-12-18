
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JOB_BOARD_WRAPS, jobBoardWrap, wrapBackground } from '../lib/job-board/wraps.js';
describe('job-board graphics registry', () => {
  it('every wrap has path/size/prompt/fallback', () => {
    for (const w of JOB_BOARD_WRAPS) {
      assert.ok(w.planned_path.startsWith('public/textures/job-board/'), w.id);
      assert.ok(/^\d+x\d+$/.test(w.size), w.id);
      assert.ok(w.prompt.length > 20 && w.fallback_base && w.fallback_accent, w.id);
    }
  });
  it('lookup + background fallback', () => {
    assert.equal(jobBoardWrap('finder-hero').surface.includes('finder'), true);
    assert.equal(jobBoardWrap('nope'), null);
    assert.ok(wrapBackground('finder-hero').backgroundImage.includes('textures/job-board/finder-hero.jpg'));
    assert.deepEqual(wrapBackground('nope'), {});
  });
});
