// tests/portal-suck-stall.test.mjs — Soccer Round: the portal suck-in
// overlay must never sit on a frozen frame. stallDecision is the pure
// watchdog (lib/portal-suck.js): re-kick play() when the video stalls,
// engage travel when it cannot advance.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { stallDecision } from '../lib/portal-suck.js';

describe('stallDecision', () => {
  it('waits briefly for a fresh video to start', () => {
    assert.equal(
      stallDecision({ mountedAtMs: 0, lastAdvanceAtMs: 0, currentTime: 0, paused: true, ended: false, nowMs: 1000 }),
      'wait');
  });
  it('re-kicks play when a fresh video never starts', () => {
    assert.equal(
      stallDecision({ mountedAtMs: 0, lastAdvanceAtMs: 0, currentTime: 0, paused: true, ended: false, nowMs: 5000 }),
      'play');
  });
  it('engages travel when a fresh video still has not started', () => {
    assert.equal(
      stallDecision({ mountedAtMs: 0, lastAdvanceAtMs: 0, currentTime: 0, paused: true, ended: false, nowMs: 10000 }),
      'engage');
  });
  it('re-kicks play when a playing video stalls mid-way', () => {
    assert.equal(
      stallDecision({ mountedAtMs: 0, lastAdvanceAtMs: 1000, currentTime: 2, paused: false, ended: false, nowMs: 4000 }),
      'play');
  });
  it('engages travel when a stalled video cannot be revived', () => {
    assert.equal(
      stallDecision({ mountedAtMs: 0, lastAdvanceAtMs: 1000, currentTime: 2, paused: false, ended: false, nowMs: 6000 }),
      'engage');
  });
  it('engages as soon as the video ends (no black wait)', () => {
    assert.equal(
      stallDecision({ mountedAtMs: 0, lastAdvanceAtMs: 9000, currentTime: 10, paused: false, ended: true, nowMs: 9500 }),
      'engage');
  });
  it('waits while a video is advancing normally', () => {
    assert.equal(
      stallDecision({ mountedAtMs: 0, lastAdvanceAtMs: 5000, currentTime: 5, paused: false, ended: false, nowMs: 5100 }),
      'wait');
  });
});
