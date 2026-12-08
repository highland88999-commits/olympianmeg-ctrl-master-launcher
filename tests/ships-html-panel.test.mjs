// tests/ships-html-panel.test.mjs — ship menu shrink-to-fit helpers
// (ship menu fit, Merlin Dec 8, 2026). Run: node --test
// tests/ships-html-panel.test.mjs (from the repo root). Node only, no
// browser: the clamp, the viewport-relative style, and the drei
// calculatePosition factory (projection verified against THREE's own
// project(), the clamp against the phone frame).

import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

import {
  PANEL_MARGIN_PX,
  clampPanelPosition,
  panelFitStyle,
  makePanelCalculatePosition,
} from '../lib/ships/html-panel.js';

// A phone frame: 390 x 844 (iPhone-ish portrait).
const VW = 390;
const VH = 844;

test('clampPanelPosition: centred panel inside the frame stays put', () => {
  assert.deepEqual(clampPanelPosition(200, 300, 320, 400, VW, VH), [200, 300]);
});

test('clampPanelPosition: anchor at the left edge pushes the panel in to the margin', () => {
  const [x, y] = clampPanelPosition(10, 300, 320, 400, VW, VH);
  assert.equal(x, 160 + PANEL_MARGIN_PX); // left edge sits at the margin
  assert.equal(x - 160, PANEL_MARGIN_PX);
  assert.equal(y, 300);
});

test('clampPanelPosition: anchor at the right edge pushes the panel in', () => {
  const [x, y] = clampPanelPosition(380, 300, 320, 400, VW, VH);
  assert.equal(x, VW - 160 - PANEL_MARGIN_PX); // right edge sits at the margin
  assert.equal(x + 160, VW - PANEL_MARGIN_PX);
  assert.equal(y, 300);
});

test('clampPanelPosition: anchor at the top and bottom edges pushes the panel in', () => {
  assert.deepEqual(clampPanelPosition(200, 10, 320, 400, VW, VH), [200, 200 + PANEL_MARGIN_PX]);
  assert.deepEqual(clampPanelPosition(200, 830, 320, 400, VW, VH), [200, VH - 200 - PANEL_MARGIN_PX]);
});

test('clampPanelPosition: panel wider than the viewport is centred', () => {
  assert.deepEqual(clampPanelPosition(200, 300, 500, 400, VW, VH), [VW / 2, 300]);
});

test('clampPanelPosition: panel taller than the viewport is centred', () => {
  assert.deepEqual(clampPanelPosition(200, 300, 320, 900, VW, VH), [200, VH / 2]);
});

test('clampPanelPosition: a custom margin is respected', () => {
  const [x] = clampPanelPosition(10, 300, 320, 400, VW, VH, 16);
  assert.equal(x - 160, 16);
});

test('panelFitStyle: width caps at 92vw, height at 88vh, tall panels scroll inside', () => {
  const style = panelFitStyle(320);
  assert.equal(style.width, 'min(320px, 92vw)');
  assert.equal(style.maxHeight, 'min(560px, 88vh)');
  assert.equal(style.overflowY, 'auto');
  assert.equal(style.boxSizing, 'border-box');
});

test('panelFitStyle: the nominal max width is parameterised', () => {
  assert.equal(panelFitStyle(280).width, 'min(280px, 92vw)');
  assert.equal(panelFitStyle(300).width, 'min(300px, 92vw)');
});

function makeScene(aspect, groupPos) {
  const camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const group = new THREE.Group();
  group.position.set(groupPos[0], groupPos[1], groupPos[2]);
  group.updateMatrixWorld(true);
  return { camera, group };
}

function closeTo(actual, expected, tol = 0.001) {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; i++) {
    assert.ok(Math.abs(actual[i] - expected[i]) < tol, `index ${i}: ${actual[i]} vs ${expected[i]}`);
  }
}

test('makePanelCalculatePosition: anchor at screen centre stays centred', () => {
  const { camera, group } = makeScene(VW / VH, [0, 0, 0]);
  const calc = makePanelCalculatePosition({ current: null });
  closeTo(calc(group, camera, { width: VW, height: VH }), [VW / 2, VH / 2]);
});

test('makePanelCalculatePosition: projection matches THREE project() where the panel fits', () => {
  const W = 800;
  const H = 600;
  const { camera, group } = makeScene(W / H, [1, 0.5, 0]);
  const v = new THREE.Vector3(1, 0.5, 0).project(camera);
  const expected = [v.x * (W / 2) + W / 2, -(v.y * (H / 2)) + H / 2];
  const calc = makePanelCalculatePosition({ current: null });
  closeTo(calc(group, camera, { width: W, height: H }), expected);
});

test('makePanelCalculatePosition: anchor off the right edge clamps the panel inside', () => {
  const { camera, group } = makeScene(VW / VH, [5, 0, 0]);
  const calc = makePanelCalculatePosition({ current: null });
  // Fallback panel 320 wide: right edge must sit at vw - margin.
  closeTo(calc(group, camera, { width: VW, height: VH }), [VW - 160 - PANEL_MARGIN_PX, VH / 2]);
});

test('makePanelCalculatePosition: the live panel size (ref) drives the clamp', () => {
  const { camera, group } = makeScene(VW / VH, [5, 0, 0]);
  const calc = makePanelCalculatePosition({ current: { offsetWidth: 200, offsetHeight: 100 } });
  closeTo(calc(group, camera, { width: VW, height: VH }), [VW - 100 - PANEL_MARGIN_PX, VH / 2]);
});
