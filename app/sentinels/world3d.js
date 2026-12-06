// app/sentinels/world3d.js — the 3D emblem display for the Sentinels program.
//
// A small three.js scene, not a world: the order's mark floating in a red
// starfield — a black disc wearing the emblem texture, ringed in gold,
// turning slowly. The emblem is a MARK, not a wrap: it is shown whole on
// one disc, never tiled, so the mirrored S+T wrap rule does not apply.
//
// API (mirrors app/hercules/solarSystem.js): createSentinelScene(canvas,
// { reducedMotion }) returns { setSpinning(on), dispose() }. The scene
// stops turning when reduced motion is preferred.
import * as THREE from 'three';
import { SENTINELS_EMBLEM_PATH, SENTINELS_GOLD } from '@/lib/sentinels/program';

function makeStars(count, radius, color, size) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = radius + Math.random() * 6;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color, size, sizeAttenuation: true });
  return new THREE.Points(geometry, material);
}

export function createSentinelScene(canvas, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x140404);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 5.2);

  const group = new THREE.Group();
  scene.add(group);

  const whiteStars = makeStars(320, 9, 0xffffff, 0.09);
  const goldStars = makeStars(90, 9, 0xd4af37, 0.12);
  scene.add(whiteStars);
  scene.add(goldStars);

  const loader = new THREE.TextureLoader();
  const emblemTexture = loader.load(SENTINELS_EMBLEM_PATH);
  emblemTexture.colorSpace = THREE.SRGBColorSpace;

  const discGeometry = new THREE.CircleGeometry(1.5, 64);
  const discMaterial = new THREE.MeshBasicMaterial({ map: emblemTexture });
  const disc = new THREE.Mesh(discGeometry, discMaterial);
  group.add(disc);

  const ringGeometry = new THREE.TorusGeometry(1.55, 0.045, 16, 100);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(SENTINELS_GOLD) });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  group.add(ring);

  // A faint red glow disc behind the emblem, so the mark reads against the dark.
  const glowGeometry = new THREE.CircleGeometry(1.9, 64);
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0x7f1d1d),
    transparent: true,
    opacity: 0.35,
  });
  const glow = new THREE.Mesh(glowGeometry, glowMaterial);
  glow.position.z = -0.15;
  group.add(glow);

  let spinning = !reducedMotion;
  let frameId = 0;
  let disposed = false;

  function resize() {
    const width = canvas.clientWidth || 300;
    const height = canvas.clientHeight || 300;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  function tick() {
    if (disposed) return;
    if (spinning) {
      group.rotation.y += 0.004;
      whiteStars.rotation.y += 0.0004;
      goldStars.rotation.y -= 0.0003;
    }
    renderer.render(scene, camera);
    frameId = window.requestAnimationFrame(tick);
  }
  tick();

  return {
    setSpinning(on) {
      spinning = Boolean(on);
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      discGeometry.dispose();
      discMaterial.dispose();
      ringGeometry.dispose();
      ringMaterial.dispose();
      glowGeometry.dispose();
      glowMaterial.dispose();
      whiteStars.geometry.dispose();
      whiteStars.material.dispose();
      goldStars.geometry.dispose();
      goldStars.material.dispose();
      emblemTexture.dispose();
      renderer.dispose();
    },
  };
}
