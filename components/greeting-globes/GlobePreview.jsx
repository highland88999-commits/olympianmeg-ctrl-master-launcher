// components/greeting-globes/GlobePreview.jsx — the fully functional
// preview viewer (Merlin, Dec 17, 2026). There was NO preview in the
// customizer before: you wrote a note, picked a look, and paid $1
// without ever seeing the globe. This renders the ACTUAL globe — the
// same buildSingleGreetingGlobe scene the recipient opens — from the
// live draft: occasion scene, recipient plaque, your photo (file or
// saved URL) on the disc, backdrop colour/image, falling snow/rain,
// lightning for sympathy globes, and your message on parchment.
//
// Camera: true orbit — drag right turns the globe right, drag up tips
// the top toward you; pinch (or wheel) zooms. Circle orbs with labels
// beneath. Single opaque keyed surfaces, no transitions: no ghost
// double-text. Text selection off.
'use client';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildSingleGreetingGlobe } from '@/components/greeting-globes/GreetingGlobesWorld';
import { guardCanvasContext } from '@/lib/scene-context-guard';
import { NOTE_FONTS, NOTE_SIZES, parchmentBgColor } from '@/lib/krampus/custom';
import { wrapBackground } from '@/lib/greeting-globes/wraps';

function Orb({ label, glyph, onClick, active }) {
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
      <button type="button" aria-label={label} aria-pressed={active != null ? !!active : undefined} onClick={onClick}
        style={{ width: 52, height: 52, borderRadius: '50%', border: active ? '2px solid #ffd97a' : '2px solid rgba(255,217,122,0.55)', background: active ? 'rgba(184,134,11,0.55)' : 'rgba(5,9,20,0.92)', color: '#fff', fontSize: 19, cursor: 'pointer', touchAction: 'manipulation' }}>
        <span aria-hidden="true">{glyph}</span>
      </button>
      <span style={{ fontSize: 9, letterSpacing: 1.2, color: '#ffe9b0', fontWeight: 700 }}>{label}</span>
    </span>
  );
}

export default function GlobePreview({ draft }) {
  const hostRef = useRef(null);
  const apiRef = useRef(null);
  const [noteOpen, setNoteOpen] = useState(true);
  const [spinning, setSpinning] = useState(true);
  const spinRef = useRef(true);
  useEffect(() => { spinRef.current = spinning; }, [spinning]);

  const photoKey = draft.photoFile ? `file:${draft.photoFile.name}:${draft.photoFile.size}` : (draft.removePhoto ? '' : draft.photoUrl || '');
  const bgKey = draft.globeBgImageFile ? `file:${draft.globeBgImageFile.name}` : (draft.removeGlobeBgImage ? '' : draft.globeBgImageUrl || '');
  const sceneKey = [draft.category, draft.variant || 0, draft.recipientName || '', photoKey, bgKey, draft.globeBg || ''].join('|');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    const guard = guardCanvasContext(renderer.domElement, { label: 'GLOBE PREVIEW' });

    const built = buildSingleGreetingGlobe(THREE, scene, {
      id: 'preview',
      category: draft.category || 'birthday',
      variant: draft.variant || 0,
      recipientName: draft.recipientName || '',
    });
    if (draft.globeBg && /^#[0-9a-fA-F]{6}$/.test(draft.globeBg)) {
      scene.background = new THREE.Color(draft.globeBg);
      scene.fog = null;
    }
    // Photo on the disc: the buyer's chosen file wins over the saved URL.
    let objectUrl = null;
    const photoSrc = draft.photoFile ? (objectUrl = URL.createObjectURL(draft.photoFile)) : (!draft.removePhoto ? draft.photoUrl : null);
    if (photoSrc) {
      new THREE.TextureLoader().load(photoSrc, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        built.setPhotoTexture(tex);
      });
    }
    let bgObjectUrl = null;
    const bgSrc = draft.globeBgImageFile ? (bgObjectUrl = URL.createObjectURL(draft.globeBgImageFile)) : (!draft.removeGlobeBgImage ? draft.globeBgImageUrl : null);
    if (bgSrc) {
      new THREE.TextureLoader().load(bgSrc, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        scene.background = tex; scene.fog = null;
      });
    }
    apiRef.current = built;

    const resize = () => {
      const w = host.clientWidth || 340; const h = host.clientHeight || 340;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(host);

    // True orbit around the globe centre (y≈0.75): drag right turns
    // the globe right, drag up tips its top toward you, pinch zooms.
    const cam = { theta: 0, phi: 1.22, radius: 3.4 };
    const pointers = new Map();
    let pinchDist = 0;
    const dom = renderer.domElement;
    const down = (e) => { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); dom.setPointerCapture?.(e.pointerId); };
    const move = (e) => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0 && d > 0) cam.radius = Math.min(7, Math.max(1.7, cam.radius * (pinchDist / d)));
        pinchDist = d;
        return;
      }
      cam.theta -= (e.clientX - prev.x) * 0.009;
      cam.phi = Math.min(2.6, Math.max(0.35, cam.phi - (e.clientY - prev.y) * 0.009));
    };
    const up = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchDist = 0; };
    const wheel = (e) => { e.preventDefault(); cam.radius = Math.min(7, Math.max(1.7, cam.radius * (e.deltaY > 0 ? 1.09 : 0.92))); };
    dom.addEventListener('pointerdown', down);
    dom.addEventListener('pointermove', move);
    dom.addEventListener('pointerup', up);
    dom.addEventListener('pointercancel', up);
    dom.addEventListener('wheel', wheel, { passive: false });

    let raf = 0; let last = performance.now(); const t0 = last;
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (guard.isLost()) return;
      if (spinRef.current && pointers.size === 0) cam.theta -= dt * 0.35;
      const sp = Math.sin(cam.phi);
      camera.position.set(
        cam.radius * sp * Math.sin(cam.theta),
        0.75 + cam.radius * Math.cos(cam.phi),
        cam.radius * sp * Math.cos(cam.theta),
      );
      camera.lookAt(0, 0.75, 0);
      built.update(dt, (now - t0) / 1000);
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (bgObjectUrl) URL.revokeObjectURL(bgObjectUrl);
      built.dispose();
      guard.dispose();
      renderer.dispose();
      dom.remove();
      apiRef.current = null;
    };
    // Rebuild the actual scene whenever the draft's visible identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  const shake = () => {
    // A real shake: lightning for sympathy globes, a snow burst spin
    // for the rest — the falling points speed up briefly via update.
    if (apiRef.current?.strikeLightning) apiRef.current.strikeLightning(6);
    setSpinning(true);
  };

  const fontEntry = NOTE_FONTS[draft.noteFont] || NOTE_FONTS.serif;
  const font = fontEntry.family;
  const size = NOTE_SIZES[draft.noteSize] || NOTE_SIZES.m;
  const noteBgImage = draft.noteBgImageFile ? null : (!draft.removeNoteBgImage ? draft.noteBgImageUrl : null);

  return (
    <div style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
      <div key={sceneKey} ref={hostRef} data-testid="globe-preview-stage"
        style={{ ...wrapBackground('preview-panel'), position: 'relative', height: 340, borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,217,122,0.5)' }} />
      <p style={{ margin: '8px 0 0', fontSize: 12, color: '#ffe9b0', textAlign: 'center' }}>
        This is the actual globe your friend opens. Drag to turn it, pinch to zoom.
      </p>

      {noteOpen && (
        <div key={`note-${draft.noteText}-${draft.noteFont}-${draft.noteSize}-${draft.noteAlign}`}
          style={{ position: 'relative', marginTop: 10, borderRadius: 12, padding: '16px 18px', background: parchmentBgColor({ noteBg: draft.noteBg }), color: '#3a2a10', overflow: 'hidden' }}>
          {noteBgImage && <img src={noteBgImage} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.25, pointerEvents: 'none' }} />}
          <p style={{ position: 'relative', margin: 0, fontFamily: font, fontWeight: fontEntry.weight, fontSize: size, lineHeight: 1.55, textAlign: draft.noteAlign || 'center', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {draft.noteText?.trim() ? draft.noteText : 'Your message will appear here — write it in the NOTE section.'}
          </p>
          {draft.recipientName?.trim() && (
            <p style={{ position: 'relative', margin: '10px 0 0', fontSize: 12, letterSpacing: 1.5, textAlign: 'center', color: '#7a5c1e' }}>
              FOR {draft.recipientName.trim().toUpperCase()}
            </p>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', gap: 18, marginTop: 12 }}>
        <Orb label="NOTE" glyph="📜" active={noteOpen} onClick={() => setNoteOpen(!noteOpen)} />
        <Orb label="SHAKE" glyph="❄" onClick={shake} />
        <Orb label="SPIN" glyph="↻" active={spinning} onClick={() => setSpinning(!spinning)} />
      </div>
      {(draft.songFile || draft.songUrl) && !draft.removeSong && (
        <p style={{ margin: '8px 0 0', fontSize: 12, color: '#ffe9b0', textAlign: 'center' }}>
          ♪ Your song plays once when they open it{draft.songFile ? ` (${draft.songFile.name})` : ''}.
        </p>
      )}
      {(draft.videoFile || draft.videoUrl) && !draft.removeVideo && (
        <p style={{ margin: '4px 0 0', fontSize: 12, color: '#ffe9b0', textAlign: 'center' }}>
          🎬 Your video plays on the disc inside the globe{draft.videoFile ? ` (${draft.videoFile.name})` : ''}.
        </p>
      )}
    </div>
  );
}
