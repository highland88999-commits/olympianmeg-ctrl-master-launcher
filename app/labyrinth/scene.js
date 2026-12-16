/**
 * Labyrinth — three.js scene factory.
 * First-person-readable elevated view of a dark stone maze:
 * glowing player orb, collectible tokens, an exit portal,
 * and the Watching Eye (the eye-tracking motif from the second source repo) that
 * tracks the player's movement. Restrained bloom, full dispose.
 *
 * WAVE 5 (characters-everywhere): when options.characterPreview is
 * set (the page resolves the user's profile character through the
 * pick chain), the player's token becomes that character — a
 * circular preview billboard riding the orb's glide. The orb is the
 * fallback and the stand-in until the image arrives: on load the
 * billboard fades in and the orb yields; on any failure the orb
 * simply stays, exactly as before. Visual swap only — movement,
 * collision and the maze logic in maze.js never see this.
 */
import * as THREE from 'three';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { stoneWallTexture, floorTexture } from './painters.js';
import { labyrinthWrapFor, labyrinthStageSurfaces } from '../../lib/labyrinth/wraps.js';

export const CELL = 4;
const WALL_H = 3;
const WALL_T = 0.35;

// Bloom: restrained — only glowing things (player, tokens, exit, eye) bloom.
export const BLOOM = { strength: 0.45, radius: 0.2, threshold: 0.6 };

function cellToWorld(x, y, size) {
  return {
    x: (x - (size - 1) / 2) * CELL,
    z: (y - (size - 1) / 2) * CELL,
  };
}

export function createLabyrinthScene(container, game, options = {}) {
  const reducedMotion = !!options.reducedMotion;
  const stageIndex = options.stageIndex || 0;
  const stageSurfaces = labyrinthStageSurfaces(stageIndex);
  const size = game.maze.size;
  const half = ((size - 1) / 2) * CELL;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060d);
  // Deeper stages darker (options.darkness 0..0.88): fog closes in,
  // ambient/moon dim — floor kept, nothing fully dark (glow law).
  const darkness = Math.min(0.9, Math.max(0, options.darkness || 0));
  scene.fog = new THREE.Fog(0x05060d, 28 - darkness * 14, 80 - darkness * 38);

  // --- Wrap art (lib/labyrinth/wraps.js) ---
  // Catalog textures wire in over the procedural painters; missing
  // package art attempts its delivery path and, until it arrives,
  // the procedural/fallback colour simply stays. Mirrored in every
  // edge (wrap law) and the light animates via a slow offset drift.
  const animatedWraps = [];
  let disposed = false;
  function loadWrap(surfaceId, apply, repeat = 1) {
    const wrap = labyrinthWrapFor(surfaceId);
    if (!wrap.path) return;
    new THREE.TextureLoader().load(
      wrap.path,
      (tex) => {
        if (disposed) { tex.dispose(); return; }
        tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
        tex.repeat.set(repeat, repeat);
        tex.colorSpace = THREE.SRGBColorSpace;
        animatedWraps.push(tex);
        apply(tex);
      },
      undefined,
      () => { /* art not delivered yet: fallback stays, no error state */ }
    );
  }

  // Night sky dome wearing the shared starfield catalog wrap.
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x0a0c18, side: THREE.BackSide, fog: false });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), skyMat);
  scene.add(sky);
  loadWrap('maze-sky-starfield', (tex) => {
    skyMat.map = tex;
    skyMat.color.set(0x8890b8);
    skyMat.needsUpdate = true;
  }, 3);

  const camera = new THREE.PerspectiveCamera(
    60,
    container.clientWidth / Math.max(1, container.clientHeight),
    0.1,
    400
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  // Context-loss guard (fleet rollout 2026-10-15): transient losses heal
  // in place; a loss that stays gone surfaces the FEED LOST fallback,
  // and the loop below freezes while the context is lost.
  const contextGuard = guardCanvasContext(renderer.domElement, { label: 'LABYRINTH' });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  container.appendChild(renderer.domElement);

  // --- Lights ---
  scene.add(new THREE.AmbientLight(0x334, 0.9 - darkness * 0.55));
  const moon = new THREE.DirectionalLight(0x445577, 0.5 - darkness * 0.3);
  moon.position.set(-10, 20, 8);
  scene.add(moon);

  const playerLight = new THREE.PointLight(0x39ffdd, 40, 20, 1.6);
  scene.add(playerLight);

  // --- Floor ---
  const floorTex = new THREE.CanvasTexture(floorTexture(77));
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(size, size);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.95, metalness: 0 });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size * CELL + 8, size * CELL + 8),
    floorMat
  );
  loadWrap(stageSurfaces.floor, (tex) => {
    floorMat.map = tex;
    floorMat.color.set(0x8a90a8); // keep the maze dark under the wrap
    floorMat.needsUpdate = true;
  }, size);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // --- Walls (single InstancedMesh = one draw call) ---
  const wallTex = new THREE.CanvasTexture(stoneWallTexture(42));
  wallTex.colorSpace = THREE.SRGBColorSpace;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9, metalness: 0.05 });
  loadWrap(stageSurfaces.wall, (tex) => {
    wallMat.map = tex;
    wallMat.color.set(0x7d8499); // tinted dark, never bare bright stone
    wallMat.needsUpdate = true;
  }, 1);
  // Violet vein overlay creeps over deeper walls (package art;
  // fallback is the painters' own veining until delivery).
  if (stageIndex >= 1) {
    loadWrap('maze-vein-overlay', (tex) => {
      wallMat.emissiveMap = tex;
      wallMat.emissive = new THREE.Color(0x5a2a9a);
      wallMat.emissiveIntensity = 0.35;
      wallMat.needsUpdate = true;
    }, 1);
  }

  const wallGeoH = new THREE.BoxGeometry(CELL + WALL_T, WALL_H, WALL_T); // N/S walls
  const wallGeoV = new THREE.BoxGeometry(WALL_T, WALL_H, CELL + WALL_T); // E/W walls

  const placements = [];
  const { walls } = game.maze;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p = cellToWorld(x, y, size);
      const w = walls[y][x];
      if (w & 1) placements.push({ geo: 'h', x: p.x, z: p.z - CELL / 2 }); // north
      if (w & 8) placements.push({ geo: 'v', x: p.x - CELL / 2, z: p.z }); // west
      if (y === size - 1 && w & 4) placements.push({ geo: 'h', x: p.x, z: p.z + CELL / 2 }); // south edge
      if (x === size - 1 && w & 2) placements.push({ geo: 'v', x: p.x + CELL / 2, z: p.z }); // east edge
    }
  }
  const hCount = placements.filter((pl) => pl.geo === 'h').length;
  const wallMeshH = new THREE.InstancedMesh(wallGeoH, wallMat, Math.max(1, hCount));
  const wallMeshV = new THREE.InstancedMesh(wallGeoV, wallMat, Math.max(1, placements.length - hCount));
  const m4 = new THREE.Matrix4();
  let hi = 0;
  let vi = 0;
  for (const pl of placements) {
    m4.makeTranslation(pl.x, WALL_H / 2, pl.z);
    if (pl.geo === 'h') wallMeshH.setMatrixAt(hi++, m4);
    else wallMeshV.setMatrixAt(vi++, m4);
  }
  wallMeshH.instanceMatrix.needsUpdate = true;
  wallMeshV.instanceMatrix.needsUpdate = true;
  scene.add(wallMeshH, wallMeshV);

  // --- Player orb ---
  const player = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0x0b2b26,
      emissive: 0x39ffdd,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    })
  );
  loadWrap('maze-player-orb', (tex) => {
    player.material.map = tex;
    player.material.needsUpdate = true;
  });
  const start = cellToWorld(game.player.x, game.player.y, size);
  player.position.set(start.x, 0.6, start.z);
  scene.add(player);
  const playerTarget = player.position.clone();

  // --- Wave 5: profile-character billboard on the player token ---
  // A circular-cropped preview on a camera-facing sprite that rides
  // the orb's position each frame (a sibling, not a child, so the
  // orb can hide without hiding it). The teal ring keeps the token
  // readable as "you" against the dark maze. The sprite stays
  // hidden until its texture actually arrives; on any load failure
  // it removes itself and the orb simply stays — the pre-Wave-5
  // scene, unchanged.
  let playerSprite = null;
  if (options.characterPreview) {
    const S = 256;
    const disc = document.createElement('canvas');
    disc.width = disc.height = S;
    const dctx = disc.getContext('2d');
    dctx.beginPath();
    dctx.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2);
    dctx.fillStyle = '#0b2b26';
    dctx.fill();
    dctx.lineWidth = 10;
    dctx.strokeStyle = '#39ffdd';
    dctx.stroke();
    const discTex = new THREE.CanvasTexture(disc);
    discTex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex, transparent: true, depthWrite: false })
    );
    sprite.scale.set(1.7, 1.7, 1);
    sprite.position.copy(player.position);
    sprite.visible = false;
    scene.add(sprite);
    playerSprite = sprite;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (disposed) return;
      // "Cover"-fit the (square) roster preview into the disc.
      const side = Math.min(img.naturalWidth, img.naturalHeight) || S;
      const sx0 = ((img.naturalWidth || S) - side) / 2;
      const sy0 = ((img.naturalHeight || S) - side) / 2;
      dctx.save();
      dctx.beginPath();
      dctx.arc(S / 2, S / 2, S / 2 - 12, 0, Math.PI * 2);
      dctx.clip();
      dctx.drawImage(img, sx0, sy0, side, side, 6, 6, S - 12, S - 12);
      dctx.restore();
      discTex.needsUpdate = true;
      sprite.visible = true;
      player.visible = false; // the orb yields to the character
    };
    img.onerror = () => {
      // Fallback is the native orb — remove the sprite, change
      // nothing else.
      scene.remove(sprite);
      sprite.material.map.dispose();
      sprite.material.dispose();
      if (playerSprite === sprite) playerSprite = null;
    };
    img.src = options.characterPreview;
  }

  // --- Tokens ---
  const tokenGeo = new THREE.OctahedronGeometry(0.42);
  const tokenMat = new THREE.MeshStandardMaterial({
    color: 0x1a1030,
    emissive: 0xb46bff,
    emissiveIntensity: 2.4,
    roughness: 0.25,
  });
  const tokenMeshes = game.tokens.map((t) => {
    const m = new THREE.Mesh(tokenGeo, tokenMat.clone());
    const p = cellToWorld(t.x, t.y, size);
    m.position.set(p.x, 1.1, p.z);
    m.userData.baseY = 1.1;
    scene.add(m);
    return m;
  });

  loadWrap('maze-token', (tex) => {
    tokenMeshes.forEach((m) => { m.material.map = tex; m.material.needsUpdate = true; });
  });

  // --- Start marker (subtle green disc) ---
  const startMark = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 32),
    new THREE.MeshBasicMaterial({ color: 0x1a5c3f, transparent: true, opacity: 0.55 })
  );
  loadWrap('maze-start-disc', (tex) => {
    startMark.material.map = tex;
    startMark.material.needsUpdate = true;
  });
  startMark.rotation.x = -Math.PI / 2;
  startMark.position.set(start.x, 0.02, start.z);
  scene.add(startMark);

  // --- Exit portal (hidden until open) ---
  const exitGroup = new THREE.Group();
  const exitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.16, 16, 48),
    new THREE.MeshStandardMaterial({
      color: 0x0b2b1a,
      emissive: 0x39ff14,
      emissiveIntensity: 2.6,
      roughness: 0.3,
    })
  );
  exitRing.rotation.x = Math.PI / 2;
  const exitLight = new THREE.PointLight(0x39ff14, 30, 14, 1.7);
  const ep = cellToWorld(game.exit.x, game.exit.y, size);
  exitGroup.position.set(ep.x, 1.2, ep.z);
  exitGroup.add(exitRing, exitLight);
  exitGroup.visible = false;
  scene.add(exitGroup);
  loadWrap('maze-exit-portal', (tex) => {
    exitRing.material.map = tex;
    exitRing.material.emissiveMap = tex;
    exitRing.material.needsUpdate = true;
  });

  // --- The Watching Eye (eye-tracking motif from the second source repo) ---
  // Proper watching eye, small and high over the far corner — it was a
  // huge red sphere dead-centre at camera height blocking the maze
  // (Merlin footage Dec 16). White sclera, violet iris, black pupil;
  // the whole eye turns to track the player.
  const eyeGroup = new THREE.Group();
  const eyeBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 32, 32),
    new THREE.MeshStandardMaterial({
      color: 0xf2ead8,
      emissive: 0x331111,
      emissiveIntensity: 0.35,
      roughness: 0.15,
    })
  );
  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0x6a2a9a, emissive: 0x3a0a5a, emissiveIntensity: 0.7, roughness: 0.2 })
  );
  iris.position.z = 0.58;
  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000 })
  );
  pupil.position.z = 0.82;
  const eyeLight = new THREE.PointLight(0xff4444, 5, 12, 1.8);
  eyeGroup.add(eyeBall, iris, pupil, eyeLight);
  const eyeHome = { x: half + 3, y: 11, z: -half - 3 };
  eyeGroup.position.set(eyeHome.x, eyeHome.y, eyeHome.z);
  scene.add(eyeGroup);
  loadWrap('maze-eye', (tex) => {
    eyeBall.material.map = tex;
    eyeBall.material.needsUpdate = true;
  });

  // --- Post-processing: restrained bloom ---
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(container.clientWidth, container.clientHeight),
    BLOOM.strength,
    BLOOM.radius,
    BLOOM.threshold
  );
  composer.addPass(bloomPass);

  // Camera follow state
  const camTarget = new THREE.Vector3(start.x, 0, start.z);
  const camDist = Math.max(16, size * CELL * 0.85);
  const camHeight = camDist * 0.95;
  const lookOffset = new THREE.Vector3(0, 0, 3.2);

  function sync() {
    const p = cellToWorld(game.player.x, game.player.y, size);
    playerTarget.set(p.x, 0.6, p.z);
    game.tokens.forEach((t, i) => {
      tokenMeshes[i].visible = !t.collected;
    });
    exitGroup.visible = game.exit.open;
    if (reducedMotion) {
      player.position.copy(playerTarget);
      camTarget.copy(playerTarget);
    }
  }
  sync();

  let raf = 0;
  const clock = new THREE.Clock();

  function update() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Player glide toward target cell
    if (!reducedMotion) {
      player.position.lerp(playerTarget, 1 - Math.pow(0.0001, dt));
      camTarget.lerp(playerTarget, 1 - Math.pow(0.001, dt));
    } else {
      player.position.copy(playerTarget);
      camTarget.copy(playerTarget);
    }
    player.position.y = 0.6 + (reducedMotion ? 0 : Math.sin(t * 3) * 0.08);
    playerLight.position.copy(player.position).y += 1.2;
    // Wave 5: the character billboard rides the orb's glide + bob,
    // lifted so the disc stands on the cell like a token.
    if (playerSprite) {
      playerSprite.position.set(
        player.position.x,
        player.position.y + 0.55,
        player.position.z
      );
    }

    // Tokens bob / spin
    if (!reducedMotion) {
      tokenMeshes.forEach((m, i) => {
        if (!m.visible) return;
        m.position.y = m.userData.baseY + Math.sin(t * 2.2 + i * 2.1) * 0.22;
        m.rotation.y = t * 1.4 + i;
      });
      // Exit ring pulse
      if (exitGroup.visible) {
        const s = 1 + Math.sin(t * 3.5) * 0.06;
        exitRing.scale.set(s, s, 1);
      }
      // Eye idle float + track the player
      eyeGroup.position.y = eyeHome.y + Math.sin(t * 0.5) * 0.4;
    }
    eyeGroup.lookAt(player.position.x, player.position.y, player.position.z);

    // Wrap law: the light on a wrap animates — slow mirrored drift.
    if (!reducedMotion) {
      for (let i = 0; i < animatedWraps.length; i++) {
        animatedWraps[i].offset.y = Math.sin(t * 0.05 + i) * 0.02;
      }
    }

    // Camera: elevated follow with gentle sway (disabled in reduced motion)
    const sway = reducedMotion ? 0 : Math.sin(t * 0.25) * 1.2;
    camera.position.set(
      camTarget.x + sway,
      camHeight,
      camTarget.z + camDist * 0.62 + lookOffset.z
    );
    camera.lookAt(camTarget.x, 0, camTarget.z + 1.5);
  }

  function render() {
    if (disposed) return;
    raf = requestAnimationFrame(render);
    if (contextGuard.isLost()) return; // frozen while the context is gone
    update();
    composer.render();
  }
  render();

  function resize() {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  }
  window.addEventListener('resize', resize);

  function dispose() {
    contextGuard.dispose();
    disposed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', resize);
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mm) => {
          if (mm.map) mm.map.dispose();
          mm.dispose();
        });
      }
    });
    composer.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return { sync, resize, dispose, cellToWorld: (x, y) => cellToWorld(x, y, size) };
}
