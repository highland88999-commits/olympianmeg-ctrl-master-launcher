// GTA joystick (Truman phone verdict, Dec 20 2026): the stick was
// dead because pages bound it via getElementById in their mount
// effect, before isTouch flipped true and the stick rendered.
// Dec 21, 2026 universal template: the stick is ControlsCore's
// WalkJoystick and pages write scene.input.touch via onMove; the
// pure bindTouch vector law below still pins lib/gta/input.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createInput } from '../lib/gta/input.js';

// Minimal DOM fakes: element with listener registry + knob child.
function fakeEl() {
  const listeners = new Map();
  const knob = { style: {} };
  return {
    knob,
    captured: [],
    addEventListener(t, fn) {
      if (!listeners.has(t)) listeners.set(t, new Set());
      listeners.get(t).add(fn);
    },
    removeEventListener(t, fn) { listeners.get(t)?.delete(fn); },
    setPointerCapture(id) { this.captured.push(id); },
    getBoundingClientRect() { return { left: 20, top: 500, width: 120, height: 120 }; },
    querySelector(sel) { return sel === '[data-gta-joy-knob]' ? knob : null; },
    fire(type, e) {
      const ev = { preventDefault() {}, ...e };
      for (const fn of listeners.get(type) || []) fn(ev);
    },
    count(type) { return listeners.get(type)?.size || 0; },
  };
}

function fakeWindow() {
  const listeners = new Map();
  const target = {
    addEventListener(t, fn) {
      if (!listeners.has(t)) listeners.set(t, new Set());
      listeners.get(t).add(fn);
    },
    removeEventListener(t, fn) { listeners.get(t)?.delete(fn); },
    fire(type) { for (const fn of listeners.get(type) || []) fn({}); },
  };
  globalThis.window = target;
  globalThis.document = target;
  return target;
}

// Stick centre is (80, 560) per the fake rect.
const at = (pointerId, dx, dy) => ({ pointerId, clientX: 80 + dx, clientY: 560 + dy });

test('pointerdown/move drives joy axes, up = forward, knob follows', () => {
  fakeWindow();
  const input = createInput();
  const el = fakeEl();
  const bound = input.bindTouch(el, null);
  el.fire('pointerdown', at(1, 0, -50)); // full up
  assert.equal(input.touch.active, true);
  assert.equal(input.touch.joyY, 1);
  assert.equal(input.touch.joyX, 0);
  assert.deepEqual(el.captured, [1]);
  assert.match(el.knob.style.transform, /translate\(0px, -50px\)/);
  el.fire('pointermove', at(1, 50, 0)); // full right
  assert.equal(input.touch.joyX, 1);
  assert.equal(input.touch.joyY, 0);
  const st = input.update();
  assert.equal(st.moveX, 1);
  assert.equal(st.moveY, 0);
  el.fire('pointerup', at(1, 50, 0));
  assert.equal(input.touch.active, false);
  assert.equal(input.touch.joyX, 0);
  assert.match(el.knob.style.transform, /translate\(0px, 0px\)/);
  bound.cleanup();
});

test('multitouch: second finger cannot steal or reset the stick', () => {
  fakeWindow();
  const input = createInput();
  const el = fakeEl();
  const bound = input.bindTouch(el, null);
  el.fire('pointerdown', at(1, 0, -50));
  el.fire('pointerdown', at(2, 50, 50)); // JUMP finger lands on stick edge
  el.fire('pointermove', at(2, -50, 50));
  assert.equal(input.touch.joyY, 1, 'stick still owned by finger 1');
  el.fire('pointerup', at(2, -50, 50));
  assert.equal(input.touch.active, true, 'finger 2 lift does not reset');
  el.fire('pointermove', at(1, -50, 0));
  assert.equal(input.touch.joyX, -1);
  el.fire('pointercancel', at(1, -50, 0)); // iOS swallows the lift
  assert.equal(input.touch.active, false);
  assert.equal(input.touch.joyX, 0);
  bound.cleanup();
});

test('dead zone, radius clamp, blur/visibility loss resets', () => {
  const win = fakeWindow();
  const input = createInput();
  const el = fakeEl();
  const bound = input.bindTouch(el, null);
  el.fire('pointerdown', at(7, 3, -3)); // inside dead zone
  assert.equal(input.touch.joyX, 0);
  assert.equal(input.touch.joyY, 0);
  el.fire('pointermove', at(7, 500, 0)); // way past radius
  assert.equal(input.touch.joyX, 1, 'clamped to unit');
  win.fire('blur');
  assert.equal(input.touch.active, false, 'blur resets stuck stick');
  assert.equal(input.touch.joyX, 0);
  el.fire('pointerdown', at(8, 0, 50)); // full down = back
  assert.equal(input.touch.joyY, -1);
  win.fire('visibilitychange');
  assert.equal(input.touch.active, false);
  bound.cleanup();
  assert.equal(el.count('pointerdown'), 0, 'cleanup unbinds');
});

test('pages use the ControlsCore stick; old GTA stick deleted', () => {
  for (const p of ['app/truman/page.jsx', 'app/mega-city/page.jsx', 'app/babel/page-gta.jsx']) {
    const src = fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /getElementById\('gta-joystick'\)/, p);
    assert.match(src, /<ControlsCore world=/, p);
    assert.match(src, /onMove=\{\(x, y\)/, p);
    assert.doesNotMatch(src, /<TouchControls/, p);
    assert.match(src, /e\.pointerId !== dragId/, `${p} drag-look pointerId guard`);
  }
  const hud = fs.readFileSync(new URL('../lib/gta/hud.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(hud, /export function TouchControls/);
  assert.doesNotMatch(hud, /data-gta-joy-knob/);
  assert.doesNotMatch(hud, /onTouchStart/);
  const inp = fs.readFileSync(new URL('../lib/gta/input.js', import.meta.url), 'utf8');
  assert.match(inp, /setPointerCapture/);
  assert.doesNotMatch(inp, /touchstart/);
});
