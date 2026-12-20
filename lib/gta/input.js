// lib/gta/input.js — Unified keyboard + touch input for GTA gameplay.
// Keyboard: WASD/arrows move, Space jump/handbrake, Shift sprint, E enter/exit.
// Touch: left virtual joystick, right action buttons.

export function createInput() {
  const keys = {};
  const touch = {
    active: false,
    joyX: 0, joyY: 0, // -1..1
    jump: false, action: false, handbrake: false,
    camDX: 0, camDY: 0,
  };

  const state = {
    keys, touch,
    // Computed each frame
    moveX: 0, // -1 (left) .. 1 (right)
    moveY: 0, // -1 (back) .. 1 (forward)
    sprint: false,
    jump: false,
    action: false, // E / enter-exit
    handbrake: false,
  };

  function onKeyDown(e) {
    // Don't hijack typing in inputs
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    keys[e.code] = false;
  }

  // Call once per frame to compute derived state
  function update() {
    const k = keys;
    const t = touch;

    // Move axes from keyboard
    let mx = 0, my = 0;
    if (k['KeyA'] || k['ArrowLeft']) mx -= 1;
    if (k['KeyD'] || k['ArrowRight']) mx += 1;
    if (k['KeyW'] || k['ArrowUp']) my += 1;
    if (k['KeyS'] || k['ArrowDown']) my -= 1;

    // Touch joystick overrides/augments
    if (t.active) {
      mx += t.joyX;
      my += t.joyY;
    }

    // Clamp to unit circle
    const len = Math.sqrt(mx * mx + my * my);
    if (len > 1) { mx /= len; my /= len; }

    state.moveX = mx;
    state.moveY = my;
    state.sprint = !!(k['ShiftLeft'] || k['ShiftRight']);
    state.jump = !!(k['Space'] || t.jump);
    state.action = !!k['KeyE'] || t.action;
    state.handbrake = !!(k['Space'] || t.handbrake);

    // Clear one-shot touch buttons (they're edge-triggered)
    t.jump = false;
    t.action = false;

    return state;
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  }

  // Touch joystick setup — call with the joystick element once it
  // EXISTS in the DOM (TouchControls binds itself in an effect; the
  // old page-level getElementById ran before first paint, when
  // isTouch was still false and the stick was not rendered yet, so
  // bindTouch never ran and the stick was dead on Merlin's phone).
  // Pointer Events with capture + pointerId tracking — the same
  // pattern as the working Mars stick — so multitouch (stick +
  // JUMP/INTERACT + camera swipe) never steals or sticks.
  function bindTouch(joystickEl, onCamDrag) {
    let joyId = null;
    let camId = null;
    let camLast = null;

    const JOY_RADIUS = 50;
    const DEAD = 6; // px of centre slop before the stick bites

    const knob = () => (joystickEl.querySelector
      ? joystickEl.querySelector('[data-gta-joy-knob]') : null);

    function setKnob(dx, dy) {
      const k = knob();
      if (k) k.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    function resetJoy() {
      joyId = null;
      touch.joyX = 0; touch.joyY = 0;
      touch.active = false;
      setKnob(0, 0);
    }

    function applyJoy(e) {
      const r = joystickEl.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > JOY_RADIUS) { dx = dx / len * JOY_RADIUS; dy = dy / len * JOY_RADIUS; }
      setKnob(dx, dy);
      if (len < DEAD) { touch.joyX = 0; touch.joyY = 0; return; }
      touch.joyX = dx / JOY_RADIUS;
      touch.joyY = dy === 0 ? 0 : -dy / JOY_RADIUS; // up = forward
    }

    function joyDownH(e) {
      if (joyId !== null) return; // one finger owns the stick
      joyId = e.pointerId;
      touch.active = true;
      try { joystickEl.setPointerCapture(e.pointerId); } catch { /* capture is a courtesy */ }
      applyJoy(e);
      e.preventDefault();
    }

    function joyMoveH(e) {
      if (e.pointerId !== joyId) return;
      applyJoy(e);
      e.preventDefault();
    }

    function joyUpH(e) {
      if (e.pointerId !== joyId) return;
      resetJoy();
    }

    // Every loss path resets: finger lift swallowed by iOS, system
    // gesture, tab hide, window blur — never a stuck vector.
    function lossH() { if (joyId !== null) resetJoy(); camId = null; camLast = null; }

    // Camera drag (pointer-based; pages may also drag on the canvas,
    // guarded by pointerId there so the stick finger never pans).
    function camStartH(e) {
      if (camId !== null || e.pointerId === joyId) return;
      camId = e.pointerId;
      camLast = { x: e.clientX, y: e.clientY };
    }

    function camMoveH(e) {
      if (e.pointerId !== camId || !camLast) return;
      const dx = e.clientX - camLast.x;
      const dy = e.clientY - camLast.y;
      camLast = { x: e.clientX, y: e.clientY };
      if (onCamDrag) onCamDrag(dx, dy);
    }

    function camEndH(e) {
      if (e.pointerId === camId) { camId = null; camLast = null; }
    }

    joystickEl.addEventListener('pointerdown', joyDownH);
    joystickEl.addEventListener('pointermove', joyMoveH);
    joystickEl.addEventListener('pointerup', joyUpH);
    joystickEl.addEventListener('pointercancel', joyUpH);
    joystickEl.addEventListener('lostpointercapture', joyUpH);
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', lossH);
      document.addEventListener('visibilitychange', lossH);
    }

    return {
      camHandlers: {
        onPointerDown: camStartH,
        onPointerMove: camMoveH,
        onPointerUp: camEndH,
        onPointerCancel: camEndH,
      },
      cleanup() {
        resetJoy();
        joystickEl.removeEventListener('pointerdown', joyDownH);
        joystickEl.removeEventListener('pointermove', joyMoveH);
        joystickEl.removeEventListener('pointerup', joyUpH);
        joystickEl.removeEventListener('pointercancel', joyUpH);
        joystickEl.removeEventListener('lostpointercapture', joyUpH);
        if (typeof window !== 'undefined') {
          window.removeEventListener('blur', lossH);
          document.removeEventListener('visibilitychange', lossH);
        }
      },
    };
  }

  return { state, update, attach, detach, bindTouch, keys, touch };
}
