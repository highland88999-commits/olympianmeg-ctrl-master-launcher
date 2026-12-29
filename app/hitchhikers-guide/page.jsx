// Hitchhiker's Guide — a black-hole multiverse toy, evolved to match
// the Interceptor (Merlin, Dec 25 2026). Port of
// highland88999-commits/Hitchhikers-Guide-to-the-Vortex. Tap to launch
// objects (Marble up to Star) into the singularity; hold the button to
// cycle the launch ladder. The Dart Interceptor — green #00ff88,
// fastest thing in the sky — patrols the field and deflects bodies
// into safe orbits before the hole takes them. The Reverse orb flips
// gravity: the hole pushes everything out and consumes nothing until
// gravity is restored. It is also a digital photocopier (Merlin,
// Dec 25 2026): one original becomes a batch of copies - faithful
// for preservation, mirror/spectrum variants for remix, swarm for
// distribution - each stamped with its provenance, field capped,
// manifest saveable. Package round (Merlin, Dec 25 2026): upload a
// GLB model / image / video original, type how many copies, Collect
// them as a zip of actual duplicate files, Record a showcase clip,
// Send to an email / @friend / external address, declare gift gold on
// the package (declared only - no gold moves until the wallet gift
// system exists). Library round (Merlin, Dec 25 2026): stock the
// hole with a quantity ("I have 8 tomatoes"), every copy gets its
// own SKU, share the listing to friends / Agora / Alexandria, and
// each transaction makes the black hole spit one copy out and
// notify the seller (SQL staged, not run - honest offline until
// Merlin green-lights it). three.js 3D view over pure orbital
// physics; files stay on the device, sending rides the user's
// share sheet/mail app.
"use client";

import { useEffect, useRef, useState } from 'react';
import {
  TIERS,
  createWorld,
  spawnBody,
  stepWorld,
  tierForHoldTime,
  chargeFill,
  toggleGravity,
  HOLD_THRESHOLD_MS,
} from './singularity.js';
import { createHoleScene } from './hole3d.js';
import MultiverseWorld from './MultiverseWorld.jsx';
import { GUIDE_DESTINATIONS, searchDestinations } from './destinations.js';
import { parseWorldParams, mintMultiverseSeed, worldSharePath } from '../../lib/world-engine/multiverse.js';
import {
  modeById,
  nextBatch,
  nextMode,
  makeCopies,
  MAX_FIELD_BODIES,
  buildCopyManifest,
} from './photocopier.js';
import {
  classifyUpload,
  clampCopyCount,
  packagePlan,
  parseDestination,
  validateGiftGold,
  sendPlan,
  buildPackageManifest,
  packageReadme,
  copyFileName,
  safeBaseName,
  pickRecordMime,
  showcaseFileName,
  MAX_RECORD_SECONDS,
} from './photocopier-package.js';
import { supabase } from '@/lib/supabase';
import {
  INTERCEPTOR_GREEN,
  INTERCEPTOR_TAGLINE,
  createInterceptor,
  stepInterceptor,
} from './interceptor.js';

// Catalog wraps (Dec 20 pack), mirrored in every edge: background
// plate behind the scene, letter wrap filling the title, orb faces
// on every control, panel wrap on the readout plate.
const WRAP = {
  background: '/textures/worlds-seasonal-play/hitchhikers-guide-background.jpg',
  letter: '/textures/worlds-seasonal-play/hitchhikers-guide-letter.jpg',
  orbs: '/textures/worlds-seasonal-play/hitchhikers-guide-orbs.jpg',
  panel: '/textures/worlds-seasonal-play/hitchhikers-guide-panel.jpg',
};
const wrapPlate = (file, tint) => ({
  backgroundImage: `linear-gradient(rgba(2,6,12,${tint}),rgba(2,6,12,${tint})),url(${file})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
});
const wrapText = (file) => ({
  backgroundImage: `url(${file})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
});

// Plain circle orbs only (orb law): every control is a circle
// wearing the orb-face wrap, label inside, accent ring.
function Orb({ label, accent, size = 76, active = false, onClick, children, style }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active || undefined}
      className="rounded-full font-bold tracking-widest uppercase active:scale-95 touch-none flex flex-col items-center justify-center gap-0.5"
      style={{
        width: size,
        height: size,
        flex: 'none',
        border: `2px solid ${accent}`,
        color: accent,
        fontSize: size >= 90 ? 13 : 10,
        boxShadow: active ? `0 0 22px ${accent}` : `0 0 10px rgba(0,0,0,0.6)`,
        ...wrapPlate(WRAP.orbs, active ? 0.35 : 0.62),
        ...style,
      }}
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

export default function HitchhikersGuidePage() {
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  const shipRef = useRef(null);
  const slabImageRef = useRef(null); // uploaded image/video drawn on the Data Slab tier
  const assetFileRef = useRef(null); // the uploaded original File, kept for Collect
  const glbTemplateRef = useRef(null); // normalized GLB template for miniature copies
  const recorderRef = useRef(null);
  const [lockedTier, setLockedTier] = useState(0);
  const [charge, setCharge] = useState(0);
  const [holding, setHolding] = useState(false);
  const [counts, setCounts] = useState({ launched: 0, consumed: 0, rescued: 0, bodies: 0 });
  const [intercepting, setIntercepting] = useState(true);
  const [gravityReversed, setGravityReversed] = useState(false);
  const [copyBatch, setCopyBatch] = useState(12);
  const [copyMode, setCopyMode] = useState('faithful');
  const [copyStatus, setCopyStatus] = useState(null); // {made, refused, generation}
  const [asset, setAsset] = useState(null); // {name, kind, ext, size}
  const [packOpen, setPackOpen] = useState(false);
  // Info panel (Merlin, Dec 26 2026): shows for 3 seconds, then
  // collapses into an INFO orb so it stops covering the scene.
  // Tap the orb and it comes back for another 3 seconds. (His 3
  // here wins over the standing 7-second INFO law elsewhere.)
  const [infoOpen, setInfoOpen] = useState(true);
  // Multiverse mode (Merlin, Dec 29 2026): the Guide is one unified
  // program — singularity toy AND seeded walkable worlds. A shared
  // link (?mode=world&seed=...) opens straight into that world.
  const [guideMode, setGuideMode] = useState('singularity');
  const [worldSeed, setWorldSeed] = useState(() => mintMultiverseSeed());
  const [indexQuery, setIndexQuery] = useState('');
  useEffect(() => {
    const parsed = parseWorldParams(window.location.search);
    if (parsed.seed) setWorldSeed(parsed.seed);
    if (parsed.mode === 'world' || parsed.mode === 'index') setGuideMode(parsed.mode);
  }, []);
  function openWorld(seed) {
    if (seed) setWorldSeed(seed);
    setGuideMode('world');
    window.history.replaceState(null, '', worldSharePath(seed || worldSeed));
  }
  function openSingularity() {
    setGuideMode('singularity');
    window.history.replaceState(null, '', '/hitchhikers-guide');
  }
  // Guide index (Dec 29 2026): every place/world realm as a
  // destination — Visit rides its existing route, Seed grows its
  // preset seeded world here in the Guide. Listing only; no
  // portal or Floor Directory placement moves.
  function openIndex() {
    setGuideMode('index');
    window.history.replaceState(null, '', '/hitchhikers-guide?mode=index');
  }
  useEffect(() => {
    if (!infoOpen) return undefined;
    const id = setTimeout(() => setInfoOpen(false), 3000);
    return () => clearTimeout(id);
  }, [infoOpen]);
  const [destination, setDestination] = useState('');
  const [giftGold, setGiftGold] = useState('');
  const [packStatus, setPackStatus] = useState('');
  const [recording, setRecording] = useState(0); // seconds left, 0 = idle
  // Photocopier library: stock, share, spit out.
  const [libTitle, setLibTitle] = useState('');
  const [libKind, setLibKind] = useState('physical');
  const [libQty, setLibQty] = useState('8');
  const [libPrice, setLibPrice] = useState('');
  const [libDest, setLibDest] = useState({ friends: false, agora: true, alexandria: false });
  const [libStatus, setLibStatus] = useState('');
  const [myListings, setMyListings] = useState([]);
  const [shelf, setShelf] = useState([]); // Agora/Alexandria public shelf
  const [clip, setClip] = useState(null); // {blob, name, url, seconds}
  const lastManifestRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pressRef = useRef({ active: false, start: 0 });
  const interceptingRef = useRef(true);
  const gravityReversedRef = useRef(false);

  const tier = TIERS[lockedTier];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // 3D scene setup + frame loop. Physics stays pure in
  // singularity.js + interceptor.js; the view is hole3d.js.
  useEffect(() => {
    if (guideMode !== 'singularity') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const hole3d = createHoleScene(canvas, { reducedMotion });
    let raf = 0;
    let last = performance.now();

    function resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      hole3d.resize(w, h);
      worldRef.current = createWorld(w, h);
      // a resize rebuilds the world; reversed gravity survives it
      worldRef.current.gravitySign = gravityReversedRef.current ? -1 : 1;
      shipRef.current = createInterceptor(w, h);
      shipRef.current.active = interceptingRef.current;
    }
    resize();
    window.addEventListener('resize', resize);

    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const world = worldRef.current;
      if (!world) return;
      stepWorld(world, reducedMotion ? 0 : dt);
      const ship = shipRef.current;
      if (ship) {
        ship.active = interceptingRef.current;
        stepInterceptor(world, ship, reducedMotion ? 0 : dt);
      }
      hole3d.sync(world, slabImageRef.current, ship, glbTemplateRef.current);
      hole3d.render(reducedMotion ? 0 : dt);

      const rescued = ship ? ship.rescued : 0;
      setCounts((c) =>
        c.launched === world.launched && c.consumed === world.consumed && c.rescued === rescued && c.bodies === world.bodies.length
          ? c
          : { launched: world.launched, consumed: world.consumed, rescued, bodies: world.bodies.length }
      );
    }
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      hole3d.dispose();
    };
  }, [reducedMotion, guideMode]);

  // Hold-to-cycle + tap-to-launch on the big orb.
  function onPressStart(e) {
    if (e.cancelable) e.preventDefault();
    pressRef.current = { active: true, start: performance.now() };
    setHolding(true);
  }
  function onPressEnd(e) {
    if (e.cancelable) e.preventDefault();
    const { active, start } = pressRef.current;
    if (!active) return;
    pressRef.current = { active: false, start: 0 };
    setHolding(false);
    setCharge(0);
    const heldMs = performance.now() - start;
    if (heldMs < HOLD_THRESHOLD_MS && worldRef.current) {
      spawnBody(worldRef.current, lockedTier);
    }
  }

  // While held, advance the locked tier at the cycle rate.
  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => {
      const heldMs = performance.now() - pressRef.current.start;
      const next = tierForHoldTime(heldMs);
      setCharge(chargeFill(heldMs));
      if (next !== null) {
        setLockedTier((cur) => (cur === next ? cur : next));
      }
    }, 60);
    return () => clearInterval(id);
  }, [holding]);

  // Inject an original: GLB model, image, or video. The File itself is
  // kept for Collect; the field shows it on the Data Slab (image/video)
  // or as miniature models (GLB). Local object URLs only, no network.
  async function onPickMedia(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const verdict = classifyUpload(file);
    if (!verdict.ok) { setPackStatus(verdict.error); setPackOpen(true); return; }
    assetFileRef.current = file;
    glbTemplateRef.current = null;
    setAsset({ name: file.name, kind: verdict.kind, ext: verdict.ext, size: file.size });
    setLockedTier(TIERS.length - 1); // jump to the Data Slab tier
    setPackStatus(`${file.name} loaded — type copies, hit Copy, then Collect.`);
    const url = URL.createObjectURL(file);
    if (verdict.kind === 'image') {
      const img = new Image();
      img.onload = () => { slabImageRef.current = img; URL.revokeObjectURL(url); };
      img.src = url;
    } else if (verdict.kind === 'video') {
      const video = document.createElement('video');
      video.src = url;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.play().catch(() => {});
      slabImageRef.current = video;
    } else {
      // GLB: load + normalize so copies print as miniatures. A model
      // that will not parse still collects/sends as a file — the slab
      // stands in the field and the readout says so plainly.
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const buffer = await file.arrayBuffer();
        const gltf = await new GLTFLoader().parseAsync(buffer, '');
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const scale = 1.7 / Math.max(size.x, size.y, size.z, 0.0001);
        model.position.sub(center);
        const holder = new THREE.Group();
        holder.add(model);
        holder.scale.setScalar(scale);
        const template = new THREE.Group();
        template.add(holder);
        glbTemplateRef.current = template;
        slabImageRef.current = null;
        setPackStatus(`${file.name} loaded — copies will print as miniature models.`);
      } catch {
        setPackStatus(`${file.name} loaded as a file, but the model would not open here — copies ride the slab; Collect still works.`);
      }
      URL.revokeObjectURL(url);
    }
  }

  function clearField() {
    if (worldRef.current) {
      worldRef.current.bodies = [];
      worldRef.current.flashes = [];
    }
    if (shipRef.current) shipRef.current.target = null;
  }

  function toggleInterceptor() {
    setIntercepting((v) => {
      interceptingRef.current = !v;
      return !v;
    });
  }

  // The photocopier: copy the locked tier (the injected image's
  // Data Slab when media is in) into a batch of provenance-stamped
  // copies on safe ring orbits. Overflow is refused honestly.
  function runPhotocopier() {
    const world = worldRef.current;
    if (!world) return;
    const run = makeCopies(world, { tierIndex: lockedTier, count: copyBatch, modeId: copyMode });
    lastManifestRef.current = buildCopyManifest({
      originalName: tier.name,
      batch: copyBatch,
      modeId: copyMode,
      made: run.made,
      refused: run.refused,
      generation: run.generation,
      at: new Date().toISOString(),
    });
    setCopyStatus({ made: run.made, refused: run.refused, generation: run.generation });
  }

  // Save the paper trail: the manifest of the last copy run.
  function saveManifest() {
    const manifest = lastManifestRef.current;
    if (!manifest) return;
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `photocopier-manifest-gen${manifest.generation}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function sha256Hex(file) {
    try {
      const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch { return null; }
  }

  // Build the collect zip: that many actual duplicate files, the
  // manifest, a README, and the showcase clip if recorded. Returns
  // { blob, fileName, manifest } or { error } in plain English.
  async function buildPackageZip() {
    const file = assetFileRef.current;
    if (!file || !asset) return { error: 'Inject a GLB, image, or video first — then Collect.' };
    const plan = packagePlan({ size: file.size, count: copyBatch });
    if (!plan.ok) return { error: plan.error };
    const dest = parseDestination(destination);
    if (!dest.ok) return { error: dest.error };
    const gift = validateGiftGold(giftGold);
    if (!gift.ok) return { error: gift.error };
    const manifest = buildPackageManifest({
      originalName: asset.name, kind: asset.kind, ext: asset.ext, size: asset.size,
      sha256: await sha256Hex(file), copies: plan.copies, modeId: copyMode,
      generation: copyStatus ? copyStatus.generation : null,
      destination: dest, giftGold: gift.gold,
      showcase: clip ? clip.name : null, at: new Date().toISOString(),
    });
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    for (let i = 0; i < plan.copies; i += 1) {
      zip.file(copyFileName(asset.name, asset.ext, i, plan.copies), file);
    }
    zip.file('photocopier-manifest.json', JSON.stringify(manifest, null, 2));
    zip.file('README.txt', packageReadme(manifest));
    if (clip) zip.file(clip.name, clip.blob);
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    return { blob, fileName: `${safeBaseName(asset.name)}-x${plan.copies}.zip`, manifest };
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function collectCopies() {
    setPackStatus('Collecting copies into a zip…');
    const built = await buildPackageZip();
    if (built.error) { setPackStatus(built.error); return; }
    downloadBlob(built.blob, built.fileName);
    setPackStatus(`Collected ${built.manifest.copyCount} copies in ${built.fileName}.`);
  }

  // Send to the destination address. Share sheet with the zip attached
  // where the browser allows; email falls back to a pre-addressed
  // draft + the zip to attach; @friend/external gets the zip plus the
  // manifest copied to paste. Nothing posts to an external server.
  async function sendCopies() {
    const dest = parseDestination(destination);
    if (!dest.ok) { setPackStatus(dest.error); return; }
    if (dest.kind === 'none') { setPackStatus('Type a destination — email, @friend, or https:// address.'); return; }
    setPackStatus('Building the package to send…');
    const built = await buildPackageZip();
    if (built.error) { setPackStatus(built.error); return; }
    const zipFile = new File([built.blob], built.fileName, { type: 'application/zip' });
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [zipFile] }));
    const plan = sendPlan(dest, canShare);
    if (plan.method === 'share-files') {
      try {
        await navigator.share({
          files: [zipFile],
          title: 'Olympus Photocopier package',
          text: `${built.manifest.copyCount} copies of ${asset.name}, for ${dest.value} — printed on Olympus.`,
        });
        setPackStatus(`Package handed to your share sheet for ${dest.value}.`);
        return;
      } catch { /* user closed the sheet — fall through to download */ }
    }
    downloadBlob(built.blob, built.fileName);
    if (plan.method === 'mailto-plus-zip') {
      const subject = encodeURIComponent(`Olympus Photocopier: ${built.manifest.copyCount} copies of ${asset.name}`);
      const body = encodeURIComponent(`Printed for you on Olympus. Attach ${built.fileName} (just downloaded) to this email.\n\n${packageReadme(built.manifest)}`);
      window.location.href = `mailto:${dest.value}?subject=${subject}&body=${body}`;
      setPackStatus(`Zip downloaded — attach ${built.fileName} to the email draft for ${dest.value}.`);
    } else {
      try { await navigator.clipboard.writeText(JSON.stringify(built.manifest, null, 2)); } catch { /* clipboard is a nicety */ }
      setPackStatus(`Zip downloaded for ${dest.value}; manifest copied to paste. Account delivery to friends opens with the account photocopier.`);
    }
  }

  // Record a showcase clip of the print run (marketing): up to 30 s
  // of the canvas, SAVE downloads it, Collect includes it in the zip.
  function toggleRecording() {
    if (recorderRef.current) { recorderRef.current.stop(); return; }
    const canvas = canvasRef.current;
    if (!canvas || !canvas.captureStream || typeof MediaRecorder === 'undefined') {
      setPackStatus('Recording is not supported in this browser.');
      return;
    }
    const mime = pickRecordMime((m) => MediaRecorder.isTypeSupported(m));
    let recorder;
    try {
      recorder = new MediaRecorder(canvas.captureStream(30), mime ? { mimeType: mime } : undefined);
    } catch {
      setPackStatus('Recording could not start in this browser.');
      return;
    }
    const chunks = [];
    const startedAt = performance.now();
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size) chunks.push(ev.data); };
    recorder.onstop = () => {
      clearInterval(recorderRef.current && recorderRef.current.timer);
      const seconds = Math.max(1, Math.round((performance.now() - startedAt) / 1000));
      const type = recorder.mimeType || mime || 'video/webm';
      const blob = new Blob(chunks, { type });
      setClip((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return { blob, name: showcaseFileName(new Date(), type), url: URL.createObjectURL(blob), seconds };
      });
      setRecording(0);
      recorderRef.current = null;
      setPackStatus('Showcase recorded — SAVE it, or Collect and it rides in the zip.');
    };
    const timer = setInterval(() => {
      const left = MAX_RECORD_SECONDS - Math.floor((performance.now() - startedAt) / 1000);
      setRecording(Math.max(0, left));
      if (left <= 0 && recorderRef.current) recorderRef.current.stop();
    }, 500);
    recorderRef.current = { recorder, timer, stop: () => recorder.stop() };
    setRecording(MAX_RECORD_SECONDS);
    recorder.start();
    setPackStatus('Recording the print run — tap REC again to stop.');
  }

  async function libraryToken() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token || null;
    } catch { return null; }
  }

  async function libraryCall(path, opts = {}) {
    const token = await libraryToken();
    const res = await fetch(path, {
      ...opts,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }

  async function loadLibrary() {
    const [mine, agora, alexandria] = await Promise.all([
      libraryCall('/api/hitchhikers-guide/library?destination=mine'),
      libraryCall('/api/hitchhikers-guide/library?destination=agora'),
      libraryCall('/api/hitchhikers-guide/library?destination=alexandria'),
    ]);
    if (agora.data?.offline) {
      setLibStatus('Library not connected yet — its SQL is staged, waiting on Merlin. Stocking opens when it runs.');
      return;
    }
    if (mine.ok) setMyListings(mine.data.listings || []);
    const seen = new Set();
    setShelf([...(agora.data.listings || []), ...(alexandria.data.listings || [])]
      .filter((l) => !seen.has(l.id) && seen.add(l.id)));
  }

  async function stockLibrary() {
    const title = libTitle.trim() || (asset ? asset.name.replace(/\.[a-z0-9]+$/i, '') : '');
    if (!title) { setLibStatus('Name it first — "Tomatoes", say.'); return; }
    const token = await libraryToken();
    if (!token) { setLibStatus('Sign in to stock your library — inventory ties to your account.'); return; }
    setLibStatus('Printing copies into the hole…');
    const destinations = Object.keys(libDest).filter((d) => libDest[d]);
    const { ok, data } = await libraryCall('/api/hitchhikers-guide/library', {
      method: 'POST',
      body: JSON.stringify({
        title, kind: libKind, quantity: Number(libQty),
        price_gold: libPrice === '' ? 0 : Number(libPrice),
        destinations,
        asset_kind: asset ? asset.kind : 'other',
        original_name: asset ? asset.name : null,
      }),
    });
    setLibStatus(ok ? data.message : (data.error || 'Stocking failed.'));
    if (ok) loadLibrary();
  }

  // The hole visibly spits: reverse gravity burst, then restore.
  function spitVisual() {
    if (gravityReversedRef.current) return;
    toggleReverseGravity();
    setTimeout(() => { if (gravityReversedRef.current) toggleReverseGravity(); }, 2600);
  }

  async function buyListing(listing) {
    const token = await libraryToken();
    if (!token) { setLibStatus('Sign in to buy — the copy is stamped to your account.'); return; }
    setLibStatus(`Asking the hole for a ${listing.title}…`);
    const { ok, data } = await libraryCall('/api/hitchhikers-guide/library', {
      method: 'PATCH',
      body: JSON.stringify({
        item_id: listing.id, action: 'buy',
        idempotency_key: `spit-${listing.id}-${Date.now()}`,
      }),
    });
    if (ok) spitVisual();
    setLibStatus(ok ? data.message : (data.error || 'The hole would not spit.'));
    loadLibrary();
  }

  function toggleReverseGravity() {
    const world = worldRef.current;
    const sign = world ? toggleGravity(world) : gravityReversedRef.current ? 1 : -1;
    gravityReversedRef.current = sign < 0;
    setGravityReversed(sign < 0);
  }

  if (guideMode === 'world') {
    return <MultiverseWorld seed={worldSeed} onSeed={openWorld} onExit={openSingularity} />;
  }

  return (
    <div
      className="relative w-full h-[100dvh] bg-black text-cyan-100 overflow-hidden select-none"
      style={wrapPlate(WRAP.background, 0.72)}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-label="Black hole simulation" />

      <div className="absolute top-0 left-0 right-0 pt-8 pb-4 px-20 text-center pointer-events-none">
        <h1
          className="text-xl md:text-2xl font-bold tracking-[0.3em] uppercase"
          style={{ ...wrapText(WRAP.letter), filter: 'drop-shadow(0 0 12px rgba(0,255,136,0.45))' }}
        >
          A Hitchhiker&rsquo;s Guide
        </h1>
        <p className="text-xs tracking-[0.4em] uppercase mt-1" style={{ color: INTERCEPTOR_GREEN }}>
          to the multiverse
        </p>
        <p className="text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-1">
          {INTERCEPTOR_TAGLINE}
        </p>
      </div>

      <div className="absolute bottom-0 left-0 right-0 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-3 px-4">
        {infoOpen ? (
        <div
          className="text-center rounded-2xl px-5 py-2"
          style={{ ...wrapPlate(WRAP.panel, 0.55), border: `1px solid ${INTERCEPTOR_GREEN}55` }}
          role="status"
          aria-label="Guide info — collapses to the INFO orb in 3 seconds"
        >
          <div className="text-lg font-bold tracking-[0.25em] uppercase" style={{ color: tier.color }}>
            Locked: {tier.name}
          </div>
          <div className="text-[11px] text-zinc-200 tracking-widest uppercase mt-1">
            Tap to launch &middot; hold to cycle &middot; {counts.launched} launched, {counts.consumed} consumed
            {counts.rescued > 0 ? `, ${counts.rescued} intercepted` : ''}
          </div>
          <div className="text-[10px] tracking-[0.25em] uppercase mt-0.5" style={{ color: INTERCEPTOR_GREEN }}>
            {intercepting ? 'Dart Interceptor on patrol' : 'Interceptor standing down'}
          </div>
          <div
            className="text-[10px] tracking-[0.25em] uppercase mt-0.5"
            style={{ color: gravityReversed ? '#b388ff' : '#9fd8e8' }}
          >
            {gravityReversed
              ? 'Gravity reversed — the hole pushes out'
              : 'Gravity normal — the hole pulls in'}
          </div>
          <div className="text-[10px] tracking-[0.25em] uppercase mt-0.5" style={{ color: '#ff8dff' }}>
            Photocopier: &times;{copyBatch} {modeById(copyMode).name}
            {asset ? ` · ${asset.name}` : ''}
            {copyStatus
              ? ` · made ${copyStatus.made}${copyStatus.refused ? `, refused ${copyStatus.refused} at capacity` : ''} · gen ${copyStatus.generation}`
              : ` · ${modeById(copyMode).blurb}`} · field {counts.bodies}/{MAX_FIELD_BODIES}
          </div>
        </div>
        ) : (
          <Orb label="Info" accent={INTERCEPTOR_GREEN} size={60} onClick={() => setInfoOpen(true)}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>i</span>
          </Orb>
        )}

        <div className="flex flex-col items-center gap-2">
        <div className="flex items-end justify-center gap-3">
          <label
            className="rounded-full font-bold tracking-widest uppercase active:scale-95 cursor-pointer flex flex-col items-center justify-center"
            style={{
              width: 76, height: 76, flex: 'none', fontSize: 10,
              border: '2px solid #ff4dff', color: '#ff8dff',
              ...wrapPlate(WRAP.orbs, 0.62),
            }}
          >
            <span>Inject</span>
            <span>media</span>
            <input type="file" accept="image/*,video/*,.glb,.gltf,model/gltf-binary,model/gltf+json" className="hidden" onChange={onPickMedia} />
          </label>

          <button
            type="button"
            aria-label="Tap to launch, hold to cycle"
            className="rounded-full font-bold tracking-widest uppercase active:scale-95 touch-none flex flex-col items-center justify-center"
            style={{
              width: 104, height: 104, flex: 'none', fontSize: 13,
              border: `2px solid ${tier.color}`, color: tier.color,
              boxShadow: `0 0 18px ${tier.color}66`,
              ...wrapPlate(WRAP.orbs, 0.5),
            }}
            onPointerDown={onPressStart}
            onPointerUp={onPressEnd}
            onPointerLeave={onPressEnd}
            onPointerCancel={onPressEnd}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span>Tap /</span>
            <span>Hold</span>
          </button>

          <Orb
            label="Intercept"
            accent={INTERCEPTOR_GREEN}
            active={intercepting}
            onClick={toggleInterceptor}
          />
        </div>
        <div className="flex items-center justify-center gap-3">
          <Orb
            label="Reverse"
            accent="#b388ff"
            size={68}
            active={gravityReversed}
            onClick={toggleReverseGravity}
          >
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>&#8645;</span>
          </Orb>
          <Orb label="Clear" accent="#66e0ff" size={68} onClick={clearField} />
          <Orb label="Worlds" accent="#00ff88" size={68} onClick={() => openWorld()} />
          <Orb label="Guide" accent="#ffd700" size={68} onClick={openIndex}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>&#128214;</span>
          </Orb>
        </div>
        <div className="flex items-center justify-center gap-3">
          <Orb
            label="Batch"
            accent="#ff8dff"
            size={60}
            onClick={() => setCopyBatch((b) => nextBatch(b))}
          >
            <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&times;{copyBatch}</span>
          </Orb>
          <Orb label="Copy" accent="#ff4dff" size={68} active={!!copyStatus} onClick={runPhotocopier}>
            <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1 }}>&#10697;</span>
          </Orb>
          <Orb
            label="Mode"
            accent="#ff8dff"
            size={60}
            onClick={() => setCopyMode((m) => nextMode(m).id)}
          >
            <span aria-hidden="true" style={{ fontSize: 11, lineHeight: 1 }}>{modeById(copyMode).name}</span>
          </Orb>
          <Orb label="Save" accent="#ffd700" size={60} active={!!copyStatus} onClick={saveManifest} />
          <Orb label="Pack" accent="#7dff9a" size={60} active={packOpen} onClick={() => setPackOpen((v) => !v)}>
            <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&#128230;</span>
          </Orb>
        </div>
        </div>

        {guideMode === 'index' && (
          <div
            className="absolute left-1/2 top-1/2 z-20 w-[min(94vw,430px)] max-h-[80dvh] overflow-y-auto rounded-3xl px-5 py-4"
            style={{
              transform: 'translate(-50%,-50%)',
              ...wrapPlate(WRAP.panel, 0.42),
              border: '1px solid rgba(255,215,0,0.55)',
              boxShadow: '0 0 34px rgba(0,0,0,0.75)',
            }}
            role="dialog"
            aria-label="Guide index of destinations"
          >
            <div className="text-center text-sm font-bold tracking-[0.3em] uppercase" style={{ color: '#ffd700' }}>
              Guide index
            </div>
            <div className="text-center text-[11px] text-zinc-200 mt-1">
              {searchDestinations(indexQuery).length} of {GUIDE_DESTINATIONS.length} destinations.
              Visit rides the realm itself; Seed grows its preset world here.
            </div>
            <input
              type="search" value={indexQuery} placeholder="Search destinations…"
              aria-label="Search destinations"
              onChange={(e) => setIndexQuery(e.target.value)}
              className="mt-3 w-full rounded-full px-4 py-2 text-center text-sm text-white outline-none"
              style={{ background: 'rgba(10,8,2,0.85)', border: '1px solid rgba(255,215,0,0.6)' }}
            />
            <div className="mt-2">
              {searchDestinations(indexQuery).map((d) => (
                <div
                  key={d.slug}
                  className="flex items-center justify-between gap-2 py-2"
                  style={{ borderBottom: '1px solid rgba(255,215,0,0.18)' }}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-50 truncate">{d.name}</div>
                    <div className="text-[10px] tracking-[0.2em] uppercase text-zinc-300">
                      {d.kind} &middot; seed {d.seed}
                    </div>
                  </div>
                  <div className="flex items-center gap-2" style={{ flex: 'none' }}>
                    <a
                      href={d.route}
                      aria-label={`Visit ${d.name}`}
                      className="rounded-full font-bold tracking-widest uppercase active:scale-95 flex items-center justify-center"
                      style={{
                        width: 54, height: 54, fontSize: 9,
                        border: '2px solid #00ff88', color: '#00ff88',
                        ...wrapPlate(WRAP.orbs, 0.62),
                      }}
                    >
                      Visit
                    </a>
                    <Orb label="Seed" accent="#ffd700" size={54} onClick={() => openWorld(d.seed)} />
                  </div>
                </div>
              ))}
              {searchDestinations(indexQuery).length === 0 && (
                <div className="text-center text-[11px] text-zinc-200 py-4">
                  No destination matches &ldquo;{indexQuery}&rdquo;.
                </div>
              )}
            </div>
            <div className="flex items-center justify-center mt-4">
              <Orb label="Close" accent="#ff8dff" size={62} onClick={openSingularity} />
            </div>
          </div>
        )}

        {packOpen && (
          <div
            className="absolute left-1/2 top-1/2 z-20 w-[min(92vw,380px)] max-h-[78dvh] overflow-y-auto rounded-3xl px-5 py-4 text-center"
            style={{
              transform: 'translate(-50%,-50%)',
              ...wrapPlate(WRAP.panel, 0.42),
              border: '1px solid rgba(125,255,154,0.55)',
              boxShadow: '0 0 34px rgba(0,0,0,0.75)',
            }}
            role="dialog"
            aria-label="Photocopier package"
          >
            <div className="text-sm font-bold tracking-[0.3em] uppercase" style={{ color: '#7dff9a' }}>
              Photocopier pack
            </div>
            <div className="text-[11px] text-zinc-200 mt-1">
              {asset
                ? `${asset.name} · ${asset.kind} · ${(asset.size / 1048576).toFixed(1)} MB`
                : 'Inject a GLB model, image, or video first.'}
            </div>
            <label className="block text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-3">
              Copies to print
              <input
                type="number" min="1" max="42" inputMode="numeric" value={copyBatch}
                onChange={(e) => setCopyBatch(clampCopyCount(e.target.value))}
                className="mt-1 w-full rounded-full px-4 py-2 text-center text-base text-white outline-none"
                style={{ background: 'rgba(2,10,6,0.85)', border: '1px solid rgba(125,255,154,0.6)' }}
              />
            </label>
            <label className="block text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-3">
              Send to (email, @friend, https://…)
              <input
                type="text" value={destination} placeholder="friend@example.com"
                onChange={(e) => setDestination(e.target.value)}
                className="mt-1 w-full rounded-full px-4 py-2 text-center text-sm text-white outline-none"
                style={{ background: 'rgba(2,10,6,0.85)', border: '1px solid rgba(102,224,255,0.6)' }}
              />
            </label>
            <label className="block text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-3">
              Gift gold declared on package
              <input
                type="number" min="0" inputMode="numeric" value={giftGold} placeholder="0"
                onChange={(e) => setGiftGold(e.target.value)}
                className="mt-1 w-full rounded-full px-4 py-2 text-center text-base text-white outline-none"
                style={{ background: 'rgba(10,8,2,0.85)', border: '1px solid rgba(255,215,0,0.6)' }}
              />
            </label>
            <div className="text-[10px] text-zinc-400 mt-1">
              Declared only — no gold moves until the wallet gift system is switched on.
            </div>
            <div className="flex items-center justify-center gap-3 mt-4">
              <Orb label="Collect" accent="#7dff9a" size={68} onClick={collectCopies}>
                <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&#11015;</span>
              </Orb>
              <Orb label={recording ? `${recording}s` : 'Rec'} accent="#ff5f6d" size={68} active={!!recording} onClick={toggleRecording}>
                <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&#9679;</span>
              </Orb>
              <Orb label="Send" accent="#66e0ff" size={68} onClick={sendCopies}>
                <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&#10148;</span>
              </Orb>
              <Orb label="Close" accent="#ff8dff" size={68} onClick={() => setPackOpen(false)} />
            </div>
            {clip && (
              <button
                type="button"
                onClick={() => downloadBlob(clip.blob, clip.name)}
                className="mt-3 rounded-full px-4 py-2 text-[11px] font-bold tracking-widest uppercase"
                style={{ border: '1px solid #ff5f6d', color: '#ff8f9a', background: 'rgba(20,2,6,0.8)' }}
              >
                Save showcase ({clip.seconds}s)
              </button>
            )}
            {packStatus && (
              <div className="text-[11px] text-zinc-100 mt-3" role="status">{packStatus}</div>
            )}

            <div className="mt-5 pt-4" style={{ borderTop: '1px solid rgba(125,255,154,0.35)' }}>
              <div className="text-sm font-bold tracking-[0.3em] uppercase" style={{ color: '#ffd700' }}>
                Library
              </div>
              <div className="text-[11px] text-zinc-200 mt-1">
                Say how many you have — the hole holds them, each copy with its own SKU.
                Every sale spits one out and notifies you. 8 tomatoes? Stock 8, share to Agora.
              </div>
              <label className="block text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-3">
                What are you stocking?
                <input
                  type="text" value={libTitle} placeholder={asset ? asset.name : 'Tomatoes'}
                  onChange={(e) => setLibTitle(e.target.value)}
                  className="mt-1 w-full rounded-full px-4 py-2 text-center text-sm text-white outline-none"
                  style={{ background: 'rgba(10,8,2,0.85)', border: '1px solid rgba(255,215,0,0.6)' }}
                />
              </label>
              <div className="flex items-center justify-center gap-3 mt-3">
                <label className="text-[10px] tracking-[0.25em] uppercase text-zinc-300">
                  I have
                  <input
                    type="number" min="1" max="999" inputMode="numeric" value={libQty}
                    onChange={(e) => setLibQty(e.target.value)}
                    className="mt-1 w-24 rounded-full px-3 py-2 text-center text-base text-white outline-none block"
                    style={{ background: 'rgba(10,8,2,0.85)', border: '1px solid rgba(255,215,0,0.6)' }}
                  />
                </label>
                <label className="text-[10px] tracking-[0.25em] uppercase text-zinc-300">
                  Gold each
                  <input
                    type="number" min="0" inputMode="numeric" value={libPrice} placeholder="0 = free"
                    onChange={(e) => setLibPrice(e.target.value)}
                    className="mt-1 w-24 rounded-full px-3 py-2 text-center text-base text-white outline-none block"
                    style={{ background: 'rgba(10,8,2,0.85)', border: '1px solid rgba(255,215,0,0.6)' }}
                  />
                </label>
                <Orb
                  label={libKind === 'physical' ? 'Physical' : 'Digital'}
                  accent="#ffd700" size={62}
                  onClick={() => setLibKind((k) => (k === 'physical' ? 'digital' : 'physical'))}
                />
              </div>
              <div className="text-[10px] tracking-[0.25em] uppercase text-zinc-300 mt-3">Share to</div>
              <div className="flex items-center justify-center gap-3 mt-2">
                <Orb label="Friends" accent="#66e0ff" size={62} active={libDest.friends}
                  onClick={() => setLibDest((d) => ({ ...d, friends: !d.friends }))} />
                <Orb label="Agora" accent="#ffd700" size={62} active={libDest.agora}
                  onClick={() => setLibDest((d) => ({ ...d, agora: !d.agora }))} />
                <Orb label="Alexandria" accent="#ff8dff" size={62} active={libDest.alexandria}
                  onClick={() => setLibDest((d) => ({ ...d, alexandria: !d.alexandria }))} />
              </div>
              <div className="flex items-center justify-center gap-3 mt-4">
                <Orb label="Stock" accent="#7dff9a" size={68} onClick={stockLibrary}>
                  <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&#9673;</span>
                </Orb>
                <Orb label="Shelf" accent="#66e0ff" size={68} onClick={loadLibrary}>
                  <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>&#8635;</span>
                </Orb>
              </div>
              {libStatus && (
                <div className="text-[11px] text-zinc-100 mt-3" role="status">{libStatus}</div>
              )}
              {myListings.length > 0 && (
                <div className="text-left mt-3">
                  <div className="text-[10px] tracking-[0.25em] uppercase text-zinc-300">In your hole</div>
                  {myListings.map((l) => (
                    <div key={l.id} className="text-[11px] text-zinc-100 mt-1">
                      {l.title} · {l.sku} · {l.inventory_label}
                      {l.destinations.length ? ` · shared: ${l.destinations.join(', ')}` : ' · private'}
                    </div>
                  ))}
                </div>
              )}
              {shelf.length > 0 && (
                <div className="text-left mt-3">
                  <div className="text-[10px] tracking-[0.25em] uppercase text-zinc-300">Agora / Alexandria shelf</div>
                  {shelf.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2 mt-2">
                      <div className="text-[11px] text-zinc-100">
                        {l.title} · {l.price_gold > 0 ? `${l.price_gold} gold` : 'free'} · {l.inventory_label}
                      </div>
                      <Orb label={l.sold_out ? 'Gone' : 'Buy'} accent="#ffd700" size={52}
                        onClick={() => !l.sold_out && buyListing(l)} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div
          className="w-64 max-w-full h-1.5 rounded-full border overflow-hidden transition-opacity"
          style={{
            opacity: holding ? 1 : 0,
            borderColor: INTERCEPTOR_GREEN,
            background: 'rgba(0,20,12,0.8)',
          }}
          aria-hidden={!holding}
        >
          <div className="h-full" style={{ width: `${charge * 100}%`, background: INTERCEPTOR_GREEN }} />
        </div>
      </div>
    </div>
  );
}
