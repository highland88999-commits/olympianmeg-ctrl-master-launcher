// Snow peak caps (Dec 2, 2026): Merlin's words — "wrap the peaks of
// the mountains in the snow texture and trim the baseline of the snow
// texture to look natural on the mountains peak."
//
// Verifies lib/fortress/snow-caps.js: the cap geometry (a cone over
// the top of the mountain, centred above the spire's centre), the
// trimmed baseline (the snowline wanders, never straight; the alpha
// feathers across a band around it), and — with stubbed document +
// loader — that makeSnowCapTexture actually draws the snow image
// (TextureLoader hands back a Texture, not an image). The preview
// harness verifies the look by eye.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SNOW_CAP_FRACTION,
  SNOW_CAP_OVERHANG,
  SNOW_CAP_OPACITY,
  SNOW_CAP_REPEAT_X,
  SNOW_CAP_REPEAT_Y,
  SNOW_CAP_MAP,
  snowCapGeometry,
  snowCapEdge,
  snowCapAlpha,
  makeSnowCapTexture,
  makeSnowCapMaterial,
} from '../lib/fortress/snow-caps.js';

test('cap constants: snow on the top 45%, slightly proud, semi-transparent', () => {
  assert.equal(SNOW_CAP_FRACTION, 0.55, 'snow starts 55% up the mountain');
  assert.equal(SNOW_CAP_OVERHANG, 1.05, 'the cap sits proud of the rock (1.03 z-fought it invisible)');
  assert.equal(SNOW_CAP_OPACITY, 0.85, 'same as the shells — the rock shows through a little');
  assert.equal(SNOW_CAP_REPEAT_X, 4, 'drift bands read around the cap');
  assert.equal(SNOW_CAP_REPEAT_Y, 1, 'the fade runs once up the cap');
});

test('snowCapGeometry: a cone over the top of the mountain', () => {
  const cap = snowCapGeometry(8, 40);
  // Top 45%: radius 8 * 0.45 * 1.05, height 40 * 0.45, centre 55%
  // of the way up from the spire's centre (40 * 0.55 / 2 = 11).
  assert.ok(Math.abs(cap.radius - 8 * 0.45 * 1.05) < 1e-9, `radius ${cap.radius}`);
  assert.ok(Math.abs(cap.height - 18) < 1e-9, `height ${cap.height}`);
  assert.ok(Math.abs(cap.yOffset - 11) < 1e-9, `yOffset ${cap.yOffset}`);
  // The cap's base sits inside the mountain's top: base y (centre +
  // height/2 above the spire centre, in spire units) is below the apex.
  const capTop = cap.yOffset + cap.height / 2;
  assert.ok(Math.abs(capTop - 20) < 1e-9, 'cap apex meets the spire apex');
  const capBase = cap.yOffset - cap.height / 2;
  assert.ok(capBase > -20 && capBase < 20, 'cap base is inside the spire');
  // A custom fraction still covers the top.
  const small = snowCapGeometry(10, 30, 0.7);
  assert.ok(Math.abs(small.height - 9) < 1e-9);
  assert.ok(Math.abs(small.yOffset - 10.5) < 1e-9);
});

test('snowCapEdge: the snowline wanders, never a straight line', () => {
  const edges = [];
  for (let i = 0; i <= 40; i++) edges.push(snowCapEdge(i / 40));
  const min = Math.min(...edges);
  const max = Math.max(...edges);
  assert.ok(max - min > 0.1, `edge barely wanders (${min.toFixed(2)}–${max.toFixed(2)})`);
  assert.ok(min > 0.55 && max < 0.9, `edge stays in the lower band (${min.toFixed(2)}–${max.toFixed(2)})`);
  // Periodic across the image width: no seam where the texture wraps.
  assert.ok(Math.abs(snowCapEdge(0) - snowCapEdge(1)) < 1e-9, 'edge is not periodic — the wrap would seam');
});

test('snowCapAlpha: opaque above the edge, transparent below, feathered between', () => {
  // Well above the edge: solid snow.
  assert.equal(snowCapAlpha(0.5, 0.2), 1);
  // Well below the edge: bare rock.
  assert.equal(snowCapAlpha(0.5, 0.95), 0);
  // At the edge: half.
  const edge = snowCapEdge(0.5);
  assert.ok(Math.abs(snowCapAlpha(0.5, edge) - 0.5) < 1e-9, 'half at the edge');
  // The feather is a band, not a step: alpha changes gradually.
  const above = snowCapAlpha(0.5, edge - 0.02);
  const below = snowCapAlpha(0.5, edge + 0.02);
  assert.ok(above > 0.5 && above < 1, `above-edge alpha ${above} is not feathered`);
  assert.ok(below > 0 && below < 0.5, `below-edge alpha ${below} is not feathered`);
  // The edge is jagged: at one fixed height, some columns are snow
  // and some are rock.
  const row = [];
  for (let i = 0; i <= 20; i++) row.push(snowCapAlpha(i / 20, 0.72));
  assert.ok(Math.min(...row) < 0.5 && Math.max(...row) > 0.5,
    'no column variation at the snowline — the edge is straight');
  for (const [nx, ny] of [[0, 0], [0.5, 0.5], [1, 1], [0.3, 0.8]]) {
    const a = snowCapAlpha(nx, ny);
    assert.ok(a >= 0 && a <= 1, `alpha ${a} stays in [0, 1]`);
  }
});

test('makeSnowCapTexture draws the snow image onto a fixed-size canvas', () => {
  // Regression, twice over. First cut: the TextureLoader callback
  // read naturalWidth off the Texture itself, so the draw never ran
  // and the cap rendered invisible. Second cut: the callback then
  // RESIZED the canvas to the image, and the GPU kept showing the
  // blank canvas — the cap rendered invisible (black with
  // transparency off) even though the CPU canvas held the filled
  // snow image. So the image loads directly with `new Image()` and
  // the canvas is a FIXED size, never resized after the texture is
  // created. The stubs below prove both: the image is drawn, and
  // the canvas keeps its fixed size (not the image's 8×8).
  let loadedSrc = null;
  class FakeImage {
    set src(v) {
      this._src = v;
      loadedSrc = v;
      this.width = 8;
      this.height = 8;
      this.naturalWidth = 8;
      this.naturalHeight = 8;
      if (this.onload) this.onload();
    }
    get src() { return this._src; }
  }
  const THREE = {
    MirroredRepeatWrapping: 1001,
    SRGBColorSpace: 'srgb',
    CanvasTexture: class {
      constructor(canvas) {
        this.canvas = canvas;
        this.repeat = { set() {} };
        this.needsUpdate = false;
      }
    },
    MeshStandardMaterial: class {
      constructor(props) {
        Object.assign(this, props);
      }
    },
  };
  // A fake canvas + 2d context: white pixels, so the alpha pass is
  // the only thing that changes them.
  const canvas = { width: 0, height: 0, getContext: () => ctx };
  let drawn = false;
  let putData = null;
  const ctx = {
    drawImage() { drawn = true; },
    getImageData(x, y, w, h) {
      return { data: new Uint8ClampedArray(w * h * 4).fill(255) };
    },
    putImageData(data) { putData = data; },
  };
  const prevDocument = globalThis.document;
  const prevImage = globalThis.Image;
  globalThis.document = { createElement: () => canvas };
  globalThis.Image = FakeImage;
  try {
    const tex = makeSnowCapTexture(THREE);
    assert.equal(loadedSrc, SNOW_CAP_MAP, 'cap loads the database snow image');
    assert.equal(tex.canvas, canvas);
    assert.ok(drawn, 'the snow image was never drawn — the cap is invisible');
    assert.ok(putData, 'the feathered alpha was never applied');
    assert.equal(tex.needsUpdate, true, 'texture never flagged for upload');
    // Fixed size: the canvas is NOT resized to the image (8×8) —
    // the resize is what left the GPU showing the blank canvas.
    assert.equal(canvas.width, 1024, 'canvas was resized to the image');
    assert.equal(canvas.height, 560, 'canvas was resized to the image');
    // Top row of the canvas (the apex): opaque snow. Bottom row
    // (the base): bare rock.
    const w = canvas.width;
    const h = canvas.height;
    assert.equal(putData.data[(0 * w + 0) * 4 + 3], 255, 'apex row is not opaque snow');
    assert.equal(putData.data[((h - 1) * w + 0) * 4 + 3], 0, 'base row is not bare rock');
    // The material: semi-transparent like the shells, and carrying a
    // polygon offset — the thin cap z-fights the rock without it.
    const mat = makeSnowCapMaterial(THREE);
    assert.equal(mat.opacity, SNOW_CAP_OPACITY);
    assert.equal(mat.transparent, true);
    assert.equal(mat.polygonOffset, true, 'cap has no polygon offset — it will z-fight the rock');
    assert.ok(mat.polygonOffsetFactor < 0 && mat.polygonOffsetUnits < 0,
      'offset must pull the cap toward the camera');
  } finally {
    if (prevDocument === undefined) delete globalThis.document;
    else globalThis.document = prevDocument;
    if (prevImage === undefined) delete globalThis.Image;
    else globalThis.Image = prevImage;
  }
});
