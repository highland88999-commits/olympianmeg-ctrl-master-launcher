import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGUAGE_CATALOG, catalogStats, searchLanguages, translationPath, scriptLabel } from '../lib/languages/index.js';
import { LANGUAGE_WRAPS, collageWrap } from '../lib/languages/wraps.js';
describe('languages catalog', () => {
  it('609 listed, honest coverage counts', () => {
    const s=catalogStats();
    assert.equal(s.total,609); assert.equal(s.nativeKnown,245);
    assert.equal(s.scriptKnown,602); assert.equal(s.greetings,102);
    assert.ok(s.rtl>=30); assert.equal(s.collages,18);
  });
  it('native/script/direction/greeting/flags populated', () => {
    const ar=LANGUAGE_CATALOG.find(l=>l.code==='ar');
    assert.equal(ar.direction,'rtl'); assert.equal(ar.script,'Arab'); assert.ok(ar.greeting); assert.ok(ar.flags.length);
    const fr=LANGUAGE_CATALOG.find(l=>l.code==='fr');
    assert.equal(fr.native,'français'); assert.ok(scriptLabel(fr).includes('Latn'));
  });
  it('search by script/greeting/country', () => {
    assert.ok(searchLanguages(LANGUAGE_CATALOG,'arab').length>5);
    assert.ok(searchLanguages(LANGUAGE_CATALOG,'bonjour').some(l=>l.code==='fr'));
    assert.equal(searchLanguages(LANGUAGE_CATALOG,'').length,609);
  });
  it('translation path honest', () => {
    const sup=new Set(['fr']); const mach=new Set(['fr']);
    assert.equal(translationPath({code:'fr'},sup,mach).kind,'app-ai');
    const rest=translationPath({code:'aa',greeting:null},sup,mach);
    assert.equal(rest.kind,'not-in-app'); assert.equal(rest.href,null); // human-ai deleted Dec 24 2026
    assert.ok(rest.label.includes('no greeting'));
  });
  it('21 wrap rows: 18 collages + 3 surfaces, honest', () => {
    assert.equal(LANGUAGE_WRAPS.length,21);
    assert.ok(collageWrap('arabic-world'));
    assert.ok(!JSON.stringify(LANGUAGE_WRAPS).toLowerCase().includes('magenta'));
  });
  it('page: opaque sticky (ghost fix), master-portal gutter, detail', () => {
    const page=readFileSync(new URL('../app/languages/page.jsx',import.meta.url),'utf8');
    assert.ok(!page.includes('backdropFilter'));
    assert.ok(page.includes('104px'));
    assert.ok(page.includes('language-detail-'));
    assert.ok(page.includes('catalogStats'));
  });
});
