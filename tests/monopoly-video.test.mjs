// tests/monopoly-video.test.mjs — one hub video feeds every canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HUB_VIDEO_SRC, PAINT_FPS, drawCover, ensureHubVideo, registerHubCanvas,
  unregisterHubCanvas, hubVideoStats, __resetHubVideoForTests,
} from '../lib/monopoly/video-canvas.js';

function stubVideo() {
  return {
    src: '',
    muted: false,
    loop: false,
    playsInline: false,
    preload: '',
    readyState: 4,
    videoWidth: 200,
    videoHeight: 100,
    currentSrc: HUB_VIDEO_SRC,
    style: {},
    setAttribute() {},
    play() { return { catch() {} }; },
    remove() {},
  };
}

function stubDoc() {
  const videos = [];
  return {
    videos,
    body: { appendChild(el) { videos.push(el); } },
    createElement(tag) {
      if (tag === 'video') return stubVideo();
      throw new Error(`unexpected element ${tag}`);
    },
  };
}

function stubCanvas(w = 100, h = 50) {
  const draws = [];
  return {
    draws,
    isConnected: true,
    width: 0,
    height: 0,
    getBoundingClientRect() { return { width: w, height: h }; },
    getContext() {
      return {
        drawImage(...args) { draws.push(args); },
      };
    },
  };
}

test('video: hub video source is the portals hub video, painter runs ~12 fps', () => {
  assert.equal(HUB_VIDEO_SRC, '/videos/portals/hub.mp4');
  assert.equal(PAINT_FPS, 12);
});

test('video: drawCover crops to cover the canvas', () => {
  const calls = [];
  const ctx = { drawImage(...a) { calls.push(a); } };
  const wide = { videoWidth: 200, videoHeight: 100 };
  assert.equal(drawCover(ctx, wide, 100, 100), true);
  // scale = max(100/200, 100/100) = 1 -> 200x100 centred: x = -50, y = 0.
  assert.deepEqual(calls[0].slice(1), [-50, 0, 200, 100]);
  const tall = { videoWidth: 100, videoHeight: 200 };
  assert.equal(drawCover(ctx, tall, 100, 100), true);
  assert.deepEqual(calls[1].slice(1), [0, -50, 100, 200]);
  assert.equal(drawCover(ctx, { videoWidth: 0, videoHeight: 0 }, 100, 100), false);
  assert.equal(calls.length, 2);
});

test('video: one <video> element no matter how many canvases register', () => {
  __resetHubVideoForTests();
  const doc = stubDoc();
  const v1 = ensureHubVideo(doc);
  const v2 = ensureHubVideo(doc);
  assert.equal(v1, v2);
  assert.equal(doc.videos.length, 1);
  assert.equal(v1.src, HUB_VIDEO_SRC);
  assert.equal(v1.muted, true);
  assert.equal(v1.loop, true);
  const a = stubCanvas();
  const b = stubCanvas(200, 100);
  assert.equal(registerHubCanvas(a, doc), true);
  assert.equal(registerHubCanvas(b, doc), true);
  assert.equal(doc.videos.length, 1);
  const stats = hubVideoStats();
  assert.equal(stats.videoElements, 1);
  assert.equal(stats.canvases, 2);
  assert.equal(stats.src, HUB_VIDEO_SRC);
  __resetHubVideoForTests();
});

test('video: the painter paints every registered canvas from the one video', async () => {
  __resetHubVideoForTests();
  const doc = stubDoc();
  const a = stubCanvas(100, 50);
  const b = stubCanvas(200, 100);
  registerHubCanvas(a, doc);
  registerHubCanvas(b, doc);
  await new Promise((r) => setTimeout(r, 250));
  const stats = hubVideoStats();
  assert.ok(stats.framesPainted >= 1, `expected >= 1 painted frame, got ${stats.framesPainted}`);
  assert.ok(a.draws.length >= 1, 'canvas A got no frames');
  assert.ok(b.draws.length >= 1, 'canvas B got no frames');
  // Cover-fit: A is 100x50, video 200x100 -> scale 0.5 -> 100x50 at (0,0).
  assert.deepEqual(a.draws[0].slice(1), [0, 0, 100, 50]);
  unregisterHubCanvas(a);
  unregisterHubCanvas(b);
  assert.equal(hubVideoStats().canvases, 0);
  __resetHubVideoForTests();
});

test('video: unregistering the last canvas stops the painter', () => {
  __resetHubVideoForTests();
  const doc = stubDoc();
  const a = stubCanvas();
  registerHubCanvas(a, doc);
  assert.equal(hubVideoStats().canvases, 1);
  unregisterHubCanvas(a);
  assert.equal(hubVideoStats().canvases, 0);
  __resetHubVideoForTests();
});
