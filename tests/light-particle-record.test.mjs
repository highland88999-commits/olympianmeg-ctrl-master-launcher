import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_RECORD_SECONDS,
  RESOLUTIONS,
  supportedFormats,
  fitResolution,
  clampSeconds,
  secondsLeft,
  shouldStop,
  clipFileName,
  estimateMegabytes,
} from '../lib/light-particle/record.js';

describe('light-particle recording formats (honest per device)', () => {
  it('iPhone-style device: only MP4 offered', () => {
    const found = supportedFormats((m) => m.startsWith('video/mp4'));
    assert.deepEqual(found.map((f) => f.id), ['mp4']);
    assert.equal(found[0].extension, 'mp4');
    assert.match(found[0].note, /Photos/);
  });
  it('Chrome-style device: WebM variants offered, no MP4 promised', () => {
    const found = supportedFormats((m) => m.startsWith('video/webm'));
    assert.deepEqual(found.map((f) => f.id), ['webm-vp9', 'webm-vp8', 'webm']);
    for (const f of found) assert.match(f.note, /Photos may refuse/);
  });
  it('device that can record nothing gets an empty list, never a fake format', () => {
    assert.deepEqual(supportedFormats(() => false), []);
    assert.deepEqual(supportedFormats(null), []);
    assert.deepEqual(supportedFormats(() => { throw new Error('nope'); }), []);
  });
  it('exact mimeType carried through for MediaRecorder', () => {
    const found = supportedFormats((m) => m === 'video/mp4');
    assert.equal(found[0].mimeType, 'video/mp4');
  });
});

describe('light-particle recording resolution', () => {
  it('portrait phone at 720p stays portrait, even dimensions', () => {
    const r = fitResolution(780, 1688, '720');
    assert.equal(r.height, 1280);
    assert.equal(r.width % 2, 0);
    assert.ok(r.width < r.height);
  });
  it('1080p box caps the long side at 1920', () => {
    const r = fitResolution(780, 1688, '1080');
    assert.equal(Math.max(r.width, r.height), 1920);
  });
  it('phone size is the canvas itself, evened for H.264', () => {
    assert.deepEqual(fitResolution(391, 843, 'phone'), { width: 392, height: 844 });
  });
  it('unknown resolution falls back to phone size; garbage dims never crash', () => {
    assert.deepEqual(fitResolution(400, 800, 'nope'), { width: 400, height: 800 });
    const r = fitResolution(0, undefined, '720');
    assert.ok(r.width >= 2 && r.height >= 2);
  });
  it('every resolution choice is labelled in plain words', () => {
    for (const r of RESOLUTIONS) assert.ok(r.label && r.note, r.id);
  });
});

describe('light-particle 10-second limit', () => {
  it('clamp never exceeds the house limit', () => {
    assert.equal(MAX_RECORD_SECONDS, 10);
    assert.equal(clampSeconds(60), 10);
    assert.equal(clampSeconds(4), 4);
    assert.equal(clampSeconds(0), 10);
    assert.equal(clampSeconds('x'), 10);
  });
  it('countdown and auto-stop agree', () => {
    assert.equal(secondsLeft(1000, 1000), 10);
    assert.equal(secondsLeft(1000, 5500), 6);
    assert.equal(secondsLeft(1000, 99999), 0);
    assert.equal(shouldStop(1000, 10999), false);
    assert.equal(shouldStop(1000, 11000), true);
  });
});

describe('light-particle clip file', () => {
  it('file name carries format extension and timestamp', () => {
    const name = clipFileName('mp4', new Date(2026, 11, 17, 23, 32, 9));
    assert.equal(name, 'olympus-particles-20261217-233209.mp4');
    assert.match(clipFileName('webm'), /\.webm$/);
    assert.match(clipFileName('../../etc'), /\.etc$/);
  });
  it('size estimate grows with resolution and stays sane', () => {
    const small = estimateMegabytes(480, 854, 10);
    const big = estimateMegabytes(1080, 1920, 10);
    assert.ok(big > small && small > 0 && big < 20);
  });
});
