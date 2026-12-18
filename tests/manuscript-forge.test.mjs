import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createDoc, createChapter, addChapter, reorderChapter, goalProgress,
  saleSplit, publishProblems, buildAlexandriaPayload, alexandriaContent,
  serializeDoc, deserializeDoc, ALEXANDRIA_TERMS,
} from '../app/manuscript-forge/manuscript.js';
import { MANUSCRIPT_WRAPS, manuscriptWrap, wrapBackground } from '../lib/manuscript-forge/wraps.js';

function doc3() {
  let d = createDoc('Dinosaurs Are Forever', 'Merlin');
  d.chapters[0].body = '<p>One two three.</p>';
  d = addChapter(d, createChapter('Two', '<p>Four five.</p>'));
  d = addChapter(d, createChapter('Three', '<p>Six.</p>'));
  return d;
}

describe('manuscript-forge alexandria chain', () => {
  it('drag reorder moves chapters, invalid indexes are no-ops', () => {
    const d = doc3();
    assert.deepEqual(reorderChapter(d, 0, 2).chapters.map((c) => c.title), ['Two', 'Three', 'Chapter 1']);
    assert.deepEqual(reorderChapter(d, 2, 0).chapters.map((c) => c.title), ['Three', 'Chapter 1', 'Two']);
    assert.equal(reorderChapter(d, -1, 1), d);
    assert.equal(reorderChapter(d, 0, 9), d);
    assert.equal(reorderChapter(d, 1, 1), d);
  });
  it('word goal progress', () => {
    const d = { ...doc3(), wordGoal: 12 };
    assert.deepEqual(goalProgress(d), { goal: 12, words: 6, remaining: 6, percent: 50 });
    assert.equal(goalProgress(doc3()).percent, 0);
  });
  it('settled terms 97/3 + $1 split plainly', () => {
    assert.deepEqual(ALEXANDRIA_TERMS, { authorShare: 0.97, olympusShare: 0.03, transactionFeeUsd: 1 });
    assert.deepEqual(saleSplit('10'), { price: 10, author: 9.7, olympus: 0.3, transactionFee: 1 });
    assert.equal(saleSplit(''), null);
    assert.equal(saleSplit('0'), null);
    assert.equal(saleSplit('abc'), null);
  });
  it('publish payload matches the Publisher Studio manuscripts row', () => {
    const d = { ...doc3(), priceUsd: '12.50', cover: { id: 'x', name: 'X wrap', file: '/textures/x.jpg' } };
    const p = buildAlexandriaPayload(d, 'user-1');
    assert.equal(p.publisher_id, 'user-1');
    assert.equal(p.title, 'Dinosaurs Are Forever');
    assert.equal(p.author, 'Merlin');
    assert.equal(p.price_btc, '12.5'); // legacy column, plain USD string
    assert.equal(p.cover_url, '/textures/x.jpg');
    assert.match(p.content, /<h2>Chapter 1<\/h2>/);
    assert.match(p.content, /<h2>Three<\/h2>/);
    assert.equal(buildAlexandriaPayload(doc3(), 'u').price_btc, ''); // free
    assert.equal(buildAlexandriaPayload(doc3(), 'u').cover_url, null);
  });
  it('publish problems are plain and honest', () => {
    assert.deepEqual(publishProblems(doc3()), []);
    assert.ok(publishProblems(createDoc('', '')).length >= 3);
    assert.ok(publishProblems({ ...doc3(), priceUsd: '-4' }).some((m) => /Price/.test(m)));
  });
  it('goal/cover/price survive save + reload; old saves still load', () => {
    const d = { ...doc3(), wordGoal: 50000, priceUsd: '9.99', cover: { id: 'a', name: 'A', file: '/t/a.jpg' } };
    const back = deserializeDoc(serializeDoc(d));
    assert.equal(back.wordGoal, 50000);
    assert.equal(back.priceUsd, '9.99');
    assert.deepEqual(back.cover, d.cover);
    const old = deserializeDoc(JSON.stringify({ title: 'Old', author: 'M', chapters: [{ id: '1', title: 'C', body: '<p>x</p>' }] }));
    assert.equal(old.wordGoal, 0);
    assert.equal(old.cover, null);
  });
  it('content escapes chapter titles for the reader', () => {
    const d = doc3(); d.chapters[0].title = '<b>Hi</b>';
    assert.match(alexandriaContent(d), /&lt;b&gt;Hi&lt;\/b&gt;/);
  });
});

describe('manuscript-forge wraps + page wiring', () => {
  it('12 wraps, paths/sizes/prompts, no magenta', () => {
    assert.equal(MANUSCRIPT_WRAPS.length, 12);
    for (const w of MANUSCRIPT_WRAPS) {
      assert.ok(w.planned_path.startsWith('public/textures/manuscript-forge/'), w.id);
      assert.ok(/^\d+x\d+$/.test(w.size), w.id);
      assert.ok(w.prompt.length > 20 && !/magenta/i.test(w.prompt), w.id);
    }
    assert.ok(manuscriptWrap('publish-orb'));
    assert.equal(manuscriptWrap('nope'), null);
    // opaque: veil clamped so backdrop never bleeds through text
    assert.match(wrapBackground('editor-page', 0.2).backgroundImage, /rgba\(10,6,3,0\.85\)/);
  });
  it('page: opaque editor keyed per chapter, orbs, drag, goal, cover, publish', () => {
    const page = readFileSync(new URL('../app/manuscript-forge/page.jsx', import.meta.url), 'utf8');
    assert.match(page, /key=\{active\.id\}/);
    assert.match(page, /wrapBackground\('editor-page', 0\.96\)/);
    assert.match(page, /draggable=/);
    assert.match(page, /reorderChapter/);
    assert.match(page, /Word goal/);
    assert.match(page, /TEXTURE_DATABASE/);
    assert.match(page, /97%/);
    assert.match(page, /from\('manuscripts'\)\.insert/);
    assert.match(page, /buildAlexandriaPayload/);
    assert.match(page, /paddingRight: 116/); // master-portal gutter
    assert.match(page, /Part of Alexandria/);
    assert.doesNotMatch(page, /mf-panel/); // translucent panel class gone
  });
  it('alexandria library shows cover_url and links the Forge', () => {
    const lib = readFileSync(new URL('../app/alexandria/page.tsx', import.meta.url), 'utf8');
    assert.match(lib, /book\.cover_url/);
    assert.match(lib, /router\.push\('\/manuscript-forge'\)/);
  });
});
