import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SYMBIOTE_WRAPS, symbioteWrap, wrapBackground } from '../lib/nexus-symbiote/wraps.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = read('app/nexus-symbiote/page.jsx');
const engine = read('app/nexus-symbiote/symbiote-engine.js');

describe('nexus symbiote maximize / minimize', () => {
  it('fullscreen orb sits top-right of the screen with label beneath', () => {
    assert.match(page, /\.nx-full-orb \{ position:absolute; top:8px; right:8px;/);
    assert.match(page, /label=\{maximized \? "Small" : "Full"\}/);
    assert.match(page, /nx-orb-label/);
  });
  it('maximized fills the viewport; loading shape is exact and untouched', () => {
    assert.match(page, /\.nx-handheld \{ position:relative; width:min\(360px,94vw\);[^}]*border-radius:40px;[^}]*padding:14px;/);
    assert.match(page, /\.nx-screen \{ width:100%; aspect-ratio:3\/4;/);
    assert.match(page, /\.nx-handheld\.max \{ position:fixed; inset:0; width:100dvw; height:100dvh; border-radius:0;/);
    assert.match(page, /\.nx-handheld\.max \.nx-screen \{ flex:1 1 auto; aspect-ratio:auto;/);
  });
  it('minimize drops .max and exits native fullscreen; native exit syncs back', () => {
    assert.match(page, /if \(maximized\) \{\s+setMaximized\(false\);/);
    assert.match(page, /document\.exitFullscreen\(\)/);
    assert.match(page, /requestFullscreen\(\)/);
    assert.match(page, /fullscreenchange/);
  });
  it('point cloud refits on maximize/minimize', () => {
    assert.match(page, /engineRef\.current\?\.resize\?\.\(\)/);
    assert.match(engine, /    resize,/);
    assert.match(engine, /uPoint/);
  });
});

describe('source label tells the truth', () => {
  it('source kind is state, so upload flips the label to YOUR CLIP', () => {
    assert.match(page, /const \[sourceKind, setSourceKind\] = useState\("demo"\)/);
    assert.match(page, /setSource\("upload"\)/);
    assert.match(page, /sourceKind === "camera" \? "LIVE CAMERA" : "YOUR CLIP"/);
    assert.doesNotMatch(page, /sourceRef\.current\.kind === "demo" \?/);
  });
});

describe('orbs and ghost-free views', () => {
  it('no rectangle buttons remain; every control is a circle orb', () => {
    assert.doesNotMatch(page, /nx-btn/);
    assert.match(page, /\.nx-orb \{ width:52px; height:52px; border-radius:50%;/);
    assert.ok((page.match(/<Orb /g) || []).length >= 10);
  });
  it('landing unmounts instead of fading; about is one opaque keyed view', () => {
    assert.match(page, /\{!entered && \(/);
    assert.doesNotMatch(page, /transition:opacity/);
    assert.doesNotMatch(page, /backdrop-filter/);
    assert.match(page, /className="nx-about" key="about"/);
    assert.match(page, /wrapBackground\("about-plate", 0\.97\)/);
  });
});

describe('wrap package', () => {
  it('12 wraps, unique ids, planned paths, full/small orb medallions', () => {
    assert.equal(SYMBIOTE_WRAPS.length, 12);
    assert.equal(new Set(SYMBIOTE_WRAPS.map((w) => w.id)).size, 12);
    for (const w of SYMBIOTE_WRAPS) {
      assert.match(w.planned_path, /^public\/textures\/nexus-symbiote\/.+\.jpg$/);
      assert.ok(w.prompt.length > 40 && !/magenta/i.test(w.prompt));
    }
    assert.ok(symbioteWrap('full-orb') && symbioteWrap('small-orb'));
    assert.equal(wrapBackground('about-plate').backgroundColor, '#080604');
  });
});
