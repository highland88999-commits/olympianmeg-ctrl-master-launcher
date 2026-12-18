import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEASONS, BASES, normalizeKeepsakePrefs, shareState } from '../lib/keepsake/upgrade.js';
import { KEEPSAKE_WRAPS } from '../lib/keepsake/wraps.js';
describe('keepsake upgrade', () => {
  it('seasons + bases catalogues', () => {
    assert.equal(SEASONS.length,5); assert.equal(BASES.length,5);
    assert.deepEqual(normalizeKeepsakePrefs({season:'petals',base:'marble'}),{season:'petals',base:'marble'});
    assert.deepEqual(normalizeKeepsakePrefs({season:'x'}),{season:'snow',base:'wood'});
  });
  it('share honesty', () => {
    assert.ok(shareState({signedIn:false}).label.includes('Sign in'));
    assert.ok(shareState({shareUrl:'https://x'}).canShare);
    assert.ok(shareState({}).label.includes('Not saved yet'));
    assert.ok(shareState({isView:true}).label.includes('viewing'));
  });
  it('12 wraps, season/base art rows, no magenta', () => {
    assert.equal(KEEPSAKE_WRAPS.length,12);
    for (const s of SEASONS) assert.ok(KEEPSAKE_WRAPS.some(w=>w.id===`season-${s.id}`),s.id);
    assert.ok(!JSON.stringify(KEEPSAKE_WRAPS).toLowerCase().includes('magenta'));
  });
  it('component: labels under orbs, Title/Message fields, panel gutters', () => {
    const src=readFileSync(new URL('../components/keepsake/KeepsakeGlobe.jsx',import.meta.url),'utf8');
    assert.ok(src.includes('LabeledOrb')); assert.ok(src.includes('Message on the plaque'));
    assert.ok(src.includes("aria-label=\"Title\"")); assert.ok(!src.includes('placeholder="Plaque"'));
    assert.ok(src.includes('calc(100vw - 164px)')); // panel clear of joystick
    assert.ok(src.includes('top: 96')); // fullscreen below master portal
    assert.ok(src.includes('keepsake-share-state'));
    const scene=readFileSync(new URL('../lib/keepsake/scene.js',import.meta.url),'utf8');
    assert.ok(scene.includes('setSeason') && scene.includes('setBase'));
  });
});
