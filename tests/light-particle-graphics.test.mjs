import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LIGHT_PARTICLE_WRAPS, lightParticleWrap, wrapBackground } from '../lib/light-particle/wraps.js';

describe('light-particle graphics registry', () => {
  it('every wrap has path/size/prompt/fallback, no magenta', () => {
    assert.equal(LIGHT_PARTICLE_WRAPS.length, 12);
    for (const w of LIGHT_PARTICLE_WRAPS) {
      assert.ok(w.planned_path.startsWith('public/textures/light-particle/'), w.id);
      assert.ok(/^\d+x\d+$/.test(w.size), w.id);
      assert.ok(w.prompt.length > 20 && w.fallback_base && w.fallback_accent, w.id);
      assert.ok(!/magenta/i.test(w.prompt), w.id);
    }
  });
  it('lookup + background fallback', () => {
    assert.equal(lightParticleWrap('control-panel').surface.includes('panel'), true);
    assert.equal(lightParticleWrap('nope'), null);
    assert.ok(wrapBackground('record-orb').backgroundImage.includes('textures/light-particle/record-orb.jpg'));
    assert.deepEqual(wrapBackground('nope'), {});
  });
  it('page wires the bottom panel, minimize orb, portal + cyan-orb gutters, recorder', () => {
    const page = readFileSync(new URL('../app/light-particle-engine/page.jsx', import.meta.url), 'utf8');
    // horizontal bottom panel, scrolls vertically, minimizes into an orb
    assert.match(page, /bottomPanel/);
    assert.match(page, /overflowY: "auto"/);
    assert.match(page, /panelOpen/);
    assert.match(page, /ariaLabel="Open controls"/);
    assert.match(page, /ariaLabel="Minimize controls"/);
    // header clear of master portal; panel clear of cyan Muse orb
    assert.match(page, /right: 116/);
    assert.match(page, /right: 92/);
    // no old right-hand side panel, no rectangle action buttons
    assert.ok(!page.includes('sidePanel'));
    // recorder: probed formats, resolution picker, 10s auto-stop, save to phone
    assert.match(page, /supportedFormats/);
    assert.match(page, /fitResolution/);
    assert.match(page, /shouldStop/);
    assert.match(page, /navigator\.share/);
    assert.match(page, /captureStream\(30\)/);
    // circle orbs with labels beneath
    assert.match(page, /borderRadius: "50%"/);
    // semi-transparent menu: light show through, text readable
    assert.match(page, /wrapBackground\("control-panel", 0\.48\)/);
    assert.match(page, /textShadow/);
    // full colour spectrum: hue wheel, palettes, custom colours
    assert.match(page, /conic-gradient\(from 0deg, #ff0000/);
    assert.match(page, /PALETTES\.map/);
    assert.match(page, /hueFromWheelPoint/);
    assert.match(page, /type="color"/);
    assert.match(page, /lpe-custom-colors/);
  });
  it('veil makes surfaces genuinely semi-transparent', () => {
    const solid = wrapBackground('control-panel');
    const glass = wrapBackground('control-panel', 0.48);
    assert.match(glass.backgroundColor, /^rgba\(10,13,24,0\.48\)$/);
    assert.match(glass.backgroundImage, /rgba\(8,10,20,0\.48\)/);
    assert.match(solid.backgroundImage, /rgba\(8,10,20,0\.86\)/);
  });
});
