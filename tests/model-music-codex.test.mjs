import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planModel, buildMuseWrapPrompt, modelToObj } from '../lib/model-generator/model.js';
import { MODEL_WRAPS } from '../lib/model-generator/wraps.js';
import { MUSIC_WRAPS } from '../lib/music-wraps/wraps.js';
import { CODEX_WRAPS } from '../lib/nexus-codex/wraps.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

describe('model generator builds the thing named (footage prompts)', () => {
  const cases = [
    ['crystal spire', 'tower'], ['Dump truck', 'vehicle'], ['Cathedral', 'castle'],
    ['Eagle', 'creature'], ['Orb', 'sphere'], ['Tomato', 'sphere'],
  ];
  for (const [prompt, type] of cases) {
    it(`${prompt} -> ${type}`, () => {
      const plan = planModel(prompt);
      assert.equal(plan.fallback, false);
      assert.equal(plan.scene.objects[0].type, type);
    });
  }
  it('unknown word is honest fallback, never faked', () => {
    const plan = planModel('zorblax');
    assert.equal(plan.fallback, true);
    assert.deepEqual(plan.unknown, ['zorblax']);
  });
  it('glow and light source are separate toggles', () => {
    const plain = planModel('eagle');
    const glow = planModel('eagle', { glow: true });
    const light = planModel('eagle', { lightSource: true });
    assert.ok(glow.scene.objects[0].emissiveIntensity >= 1.15);
    assert.equal(glow.scene.objects.length, plain.scene.objects.length);
    assert.equal(light.scene.objects.at(-1).type, 'sun');
    assert.ok(light.scene.environment.lightIntensity > plain.scene.environment.lightIntensity);
    assert.equal(light.scene.objects[0].emissiveIntensity, plain.scene.objects[0].emissiveIntensity);
  });
  it('Muse wrap prompt carries lexicon specs and wrap rules', () => {
    const text = buildMuseWrapPrompt(planModel('glowing golden dragon', { glow: true }));
    assert.match(text, /dragon: creature shape/);
    assert.match(text, /mirrored on every edge/);
    assert.match(text, /no magenta/);
  });
  it('OBJ export labels objects', () => {
    assert.match(modelToObj(planModel('eagle')), /o eagle/);
  });
});

describe('codex + music simplification', () => {
  it('codex pages cannot run off the right edge; draft saves', () => {
    const src = read('app/nexus-codex/page.jsx');
    assert.ok(src.includes("flex: '0 0 100%'"));
    assert.ok(src.includes("overflowWrap: 'anywhere'"));
    assert.ok(src.includes('nexus-codex-draft'));
    assert.ok(src.includes("borderRadius: '50%'"));
  });
  it('music nav has one label per orb, no backdrop blur ghosting', () => {
    const src = read('app/music/page.jsx');
    const nav = src.slice(src.indexOf('mu-catSlider" aria-label'), src.indexOf('</nav>', src.indexOf('mu-catSlider" aria-label')));
    assert.ok(!nav.includes('<OrbLabel>'), 'no duplicate in-orb label');
    assert.ok(nav.includes('mu-orbCaption'));
    assert.ok(!src.includes('backdrop-filter:blur'));
    assert.ok(src.includes('.mu-bg::after'));
  });
  it('wrap packages counted', () => {
    assert.equal(MODEL_WRAPS.length, 12);
    assert.equal(MUSIC_WRAPS.length, 12);
    assert.equal(CODEX_WRAPS.length, 10);
    for (const w of [...MODEL_WRAPS, ...MUSIC_WRAPS, ...CODEX_WRAPS]) {
      assert.ok(!/magenta/i.test(w.prompt.replace('no magenta', '')), w.id);
    }
  });
});
