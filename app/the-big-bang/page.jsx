'use client';

// The Big Bang — upgraded Dec 26 2026 (undecided batch 4) from
// Merlin's own repo highland88999-commits/The-big-bang (private,
// last pushed 2026-08-12): "Cosmic Genesis & Solar System".
// BEGIN EXPANSION: 20,000 stars burst out, the nebula opens,
// a wormhole tunnel, then the solar system assembles and the
// camera hunts FIND EARTH. Hold the screen to accelerate the
// journey (10x). Adapted to house law only: telemetry/
// telemetry scripts and their embedded keys stripped, CDN
// three replaced with house three + addons, rectangle menu
// button and speaker become circle orbs under the screen,
// catalog wrap on the header panel and orb faces, restart orb
// added so the journey can run again without reloading. The
// listen.moe radio stream is his, unchanged, and only plays
// after you begin.

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import OrbButton from '@/components/world/OrbButton';
import { guardCanvasContext } from '../../lib/scene-context-guard.js';

const WRAP = '/textures/worlds-sky-cosmic/the-big-bang';
const RADIO = 'https://listen.moe/fallback';
const STAR_COUNT = 20000;

const PLANETS = [
  { id: 'mercury', size: 2, distance: 70, speed: 0.1, color: 0x888888 },
  { id: 'venus', size: 5, distance: 120, speed: 0.07, color: 0xe6cc80 },
  { id: 'earth', size: 5, distance: 180, speed: 0.05, color: 0x1e40af, glow: true },
  { id: 'mars', size: 3, distance: 250, speed: 0.04, color: 0xc2410c },
  { id: 'jupiter', size: 20, distance: 450, speed: 0.02, color: 0xe6b380 },
  { id: 'saturn', size: 17, distance: 650, speed: 0.015, color: 0xffe0a3, rings: true },
  { id: 'uranus', size: 12, distance: 850, speed: 0.01, color: 0x99e6ff },
  { id: 'neptune', size: 12, distance: 1000, speed: 0.008, color: 0x004d99 },
];

const NEBULA_FRAG = `
  uniform float time; uniform float state; uniform float intensity; varying vec2 vUv;
  float noise(vec3 p) { vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(mix( fract(sin(dot(i+vec3(0,0,0), vec3(12.9898,78.233,123.12)))*43758.5453),
      fract(sin(dot(i+vec3(1,0,0), vec3(12.9898,78.233,123.12)))*43758.5453), f.x),
      mix( fract(sin(dot(i+vec3(0,1,0), vec3(12.9898,78.233,123.12)))*43758.5453),
      fract(sin(dot(i+vec3(1,1,0), vec3(12.9898,78.233,123.12)))*43758.5453), f.x), f.y),
      mix(mix( fract(sin(dot(i+vec3(0,0,1), vec3(12.9898,78.233,123.12)))*43758.5453),
      fract(sin(dot(i+vec3(1,0,1), vec3(12.9898,78.233,123.12)))*43758.5453), f.x),
      mix( fract(sin(dot(i+vec3(0,1,1), vec3(12.9898,78.233,123.12)))*43758.5453),
      fract(sin(dot(i+vec3(1,1,1), vec3(12.9898,78.233,123.12)))*43758.5453), f.x), f.y), f.z); }
  void main() {
    vec3 col = vec3(0.0);
    if (state > 1.5 && state < 3.5) {
      float d = noise(vec3(vUv * 10.0, time * 0.1));
      col = mix(vec3(0.1, 0.05, 0.2), vec3(0.1, 0.4, 0.8), d) * d * intensity;
      gl_FragColor = vec4(col, d * intensity);
    } else { discard; }
  }
`;

const WORMHOLE_FRAG = `
  uniform float time; uniform float state; uniform float intensity; varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    float dist = length(uv);
    if (state > 2.5 && state < 4.5 && dist < 1.0) {
      float tunnel = smoothstep(1.0, 0.0, dist);
      vec3 col = vec3(0.0, 0.5 + 0.5 * sin(time + dist * 20.0), 1.0) * tunnel * intensity;
      col += vec3(1.0, 1.0, 0.0) * pow(tunnel, 10.0) * intensity;
      gl_FragColor = vec4(col, tunnel * intensity);
    } else { discard; }
  }
`;

export default function TheBigBangPage() {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const apiRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState('Hold screen to accelerate the journey');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    const guard = guardCanvasContext(canvas, { label: 'THE BIG BANG' });

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.001);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 10000);
    camera.position.set(0, 0, 1);
    camera.lookAt(0, 0, 0);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 1.5, 0.4, 0.85);
    bloomPass.threshold = 0.5;
    bloomPass.strength = 1.0;
    composer.addPass(bloomPass);

    // 1. Big Bang particles.
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(STAR_COUNT * 3);
    const starVel = new Float32Array(STAR_COUNT * 3);
    const starColors = new Float32Array(STAR_COUNT * 3);
    const seedStars = () => {
      const initialColors = [new THREE.Color(0xffffff), new THREE.Color(0xffaa00), new THREE.Color(0xaa00ff)];
      for (let i = 0; i < STAR_COUNT; i += 1) {
        starPos[i * 3] = (Math.random() - 0.5) * 0.1;
        starPos[i * 3 + 1] = (Math.random() - 0.5) * 0.1;
        starPos[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
        const velocity = 50 + Math.random() * 200;
        const v = new THREE.Vector3(
          Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5,
        ).normalize().multiplyScalar(velocity);
        starVel[i * 3] = v.x; starVel[i * 3 + 1] = v.y; starVel[i * 3 + 2] = v.z;
        const c = initialColors[i % 3];
        starColors[i * 3] = c.r; starColors[i * 3 + 1] = c.g; starColors[i * 3 + 2] = c.b;
      }
      starGeo.attributes.position.needsUpdate = true;
      starGeo.attributes.velocity.needsUpdate = true;
      starGeo.attributes.color.needsUpdate = true;
    };
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('velocity', new THREE.BufferAttribute(starVel, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    seedStars();
    const starMat = new THREE.PointsMaterial({
      size: 2, vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, opacity: 1.0,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.visible = false;
    scene.add(starPoints);

    // 2. Nebula plane.
    const nebulaUniforms = {
      time: { value: 0 }, state: { value: 0 }, intensity: { value: 1.0 },
    };
    const nebulaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1000, 1000),
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: NEBULA_FRAG,
        uniforms: nebulaUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    nebulaMesh.rotation.x = Math.PI / 2;
    nebulaMesh.visible = false;
    scene.add(nebulaMesh);

    // 3. Wormhole tunnel (screen-space quad; drawn through its
    // own orthographic pass would need a second scene, so it
    // rides a plane held in front of the camera each frame).
    const wormholeUniforms = {
      time: { value: 0 }, state: { value: 0 }, intensity: { value: 1.0 },
    };
    const wormholeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 1.0); }',
        fragmentShader: WORMHOLE_FRAG,
        uniforms: wormholeUniforms, transparent: true, depthWrite: false,
      }),
    );
    wormholeMesh.visible = false;
    wormholeMesh.frustumCulled = false;
    scene.add(wormholeMesh);

    // 4. Solar system.
    const solarGroup = new THREE.Group();
    solarGroup.visible = false;
    scene.add(solarGroup);
    solarGroup.add(new THREE.PointLight(0xffffff, 5, 2000, 1));
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(30, 32, 32),
      new THREE.MeshBasicMaterial({ color: 0xffaa00 }),
    );
    solarGroup.add(sun);

    const planets = {};
    PLANETS.forEach((p) => {
      const planetGroup = new THREE.Group();
      planets[p.id] = planetGroup;
      solarGroup.add(planetGroup);
      const points = [];
      for (let i = 0; i <= 64; i += 1) {
        const theta = (i / 64) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(theta) * p.distance, 0, Math.sin(theta) * p.distance));
      }
      solarGroup.add(new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 }),
      ));
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(p.size, 32, 32),
        new THREE.MeshPhongMaterial({ color: p.color, shininess: 10 }),
      );
      planetGroup.add(mesh);
      if (p.glow) {
        mesh.add(new THREE.Mesh(
          new THREE.SphereGeometry(p.size * 1.3, 32, 32),
          new THREE.MeshBasicMaterial({
            color: 0x00ffff, side: THREE.BackSide, transparent: true, opacity: 0.8,
          }),
        ));
        const moon = new THREE.Mesh(
          new THREE.SphereGeometry(p.size * 0.3, 16, 16),
          new THREE.MeshPhongMaterial({ color: 0xaaaaaa }),
        );
        moon.position.set(p.size * 2.5, 0, p.size * 1.2);
        mesh.add(moon);
      }
      if (p.rings) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(p.size * 1.5, p.size * 2.5, 64),
          new THREE.MeshBasicMaterial({
            color: 0xffe0a3, side: THREE.DoubleSide, transparent: true, opacity: 0.5,
          }),
        );
        ring.rotation.x = Math.PI / 2;
        mesh.add(ring);
      }
    });

    // 5. Asteroids: scattered field + belt.
    const astGeo = new THREE.DodecahedronGeometry(1, 0);
    const astMat = new THREE.MeshPhongMaterial({ color: 0x999999, flatShading: true });
    const dummy = new THREE.Object3D();
    const scattered = new THREE.InstancedMesh(astGeo, astMat, 1500);
    scattered.visible = false;
    scene.add(scattered);
    for (let i = 0; i < 1500; i += 1) {
      const distance = 50 + Math.random() * 2000;
      dummy.position.copy(new THREE.Vector3(
        Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5,
      ).normalize().multiplyScalar(distance));
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.scale.setScalar(0.5 + Math.random() * 2);
      dummy.updateMatrix();
      scattered.setMatrixAt(i, dummy.matrix);
    }
    const belt = new THREE.InstancedMesh(astGeo, astMat, 800);
    solarGroup.add(belt);
    for (let i = 0; i < 800; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const distance = 280 + Math.random() * 140;
      dummy.position.set(
        Math.cos(theta) * distance, (Math.random() - 0.5) * 15, Math.sin(theta) * distance,
      );
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      dummy.scale.setScalar(0.3 + Math.random() * 1.5);
      dummy.updateMatrix();
      belt.setMatrixAt(i, dummy.matrix);
    }

    // Timeline state, his phases.
    let gameState = 0;
    let phaseTime = 0;
    let accelerating = false;
    let countdown = 0;
    const clock = new THREE.Clock();
    const PHASES = {
      1: 'THE BIG BANG', 2: 'COSMIC EXPANSION', 3: 'WORMHOLE',
      4: 'SOLAR SYSTEM', 5: 'FIND EARTH',
    };

    apiRef.current = {
      begin() {
        seedStars();
        starMat.blending = THREE.AdditiveBlending;
        starMat.opacity = 1.0;
        starMat.size = 2;
        starMat.color.set(0xffffff);
        nebulaUniforms.intensity.value = 1.0;
        nebulaUniforms.state.value = 0;
        wormholeUniforms.intensity.value = 1.0;
        wormholeUniforms.state.value = 0;
        nebulaMesh.visible = false;
        wormholeMesh.visible = false;
        solarGroup.visible = false;
        scattered.visible = false;
        camera.position.set(0, 0, 1);
        camera.lookAt(0, 0, 0);
        gameState = 1;
        phaseTime = 0;
        countdown = 0;
        starPoints.visible = true;
        bloomPass.strength = 10.0;
        setMessage('');
        setPhase(PHASES[1]);
      },
      setAccelerating(on) { accelerating = on; },
    };

    let raf = 0;
    const resize = () => {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (guard.isLost()) return;
      let delta = Math.min(clock.getDelta(), 0.1);
      if (accelerating && gameState > 0) delta *= 10;
      const time = clock.getElapsedTime();
      if (gameState > 0) phaseTime += delta;
      nebulaUniforms.time.value = time;
      wormholeUniforms.time.value = time;

      if (gameState === 1) {
        const posArr = starGeo.attributes.position.array;
        const velArr = starGeo.attributes.velocity.array;
        for (let i = 0; i < STAR_COUNT; i += 1) {
          posArr[i * 3] += velArr[i * 3] * delta;
          posArr[i * 3 + 1] += velArr[i * 3 + 1] * delta;
          posArr[i * 3 + 2] += velArr[i * 3 + 2] * delta;
          velArr[i * 3] *= 0.999; velArr[i * 3 + 1] *= 0.999; velArr[i * 3 + 2] *= 0.999;
        }
        starGeo.attributes.position.needsUpdate = true;
        camera.position.z += delta * 10;
        camera.lookAt(0, 0, 0);
        bloomPass.strength = THREE.MathUtils.lerp(10.0, 1.0, Math.min(phaseTime / 5, 1));
        if (phaseTime > 5) {
          gameState = 2; phaseTime = 0;
          starMat.blending = THREE.NormalBlending;
          scattered.visible = true;
          nebulaMesh.visible = true;
          setPhase(PHASES[2]);
        }
      } else if (gameState === 2) {
        camera.position.z += delta * 50;
        nebulaUniforms.state.value = gameState;
        if (phaseTime > 15) {
          nebulaUniforms.intensity.value = THREE.MathUtils.lerp(1.0, 0.0, (phaseTime - 15) / 5);
        }
        if (phaseTime > 20) {
          gameState = 3; phaseTime = 0;
          nebulaMesh.visible = false;
          wormholeMesh.visible = true;
          starPoints.visible = false;
          scattered.visible = false;
          setPhase(PHASES[3]);
        }
      } else if (gameState === 3) {
        wormholeUniforms.state.value = gameState;
        camera.position.z += delta * 10;
        camera.lookAt(0, 0, 0);
        if (phaseTime > 4) {
          wormholeUniforms.intensity.value = THREE.MathUtils.lerp(1.0, 0.0, (phaseTime - 4) / 1);
        }
        if (phaseTime > 5) {
          gameState = 4; phaseTime = 0;
          wormholeMesh.visible = false;
          solarGroup.visible = true;
          starMat.color.set(0x444444);
          starMat.size = 1;
          starMat.opacity = 0.3;
          starPoints.visible = true;
          scattered.visible = false;
          setPhase(PHASES[4]);
        }
      } else if (gameState === 4) {
        camera.position.set(0, 100, -2000 + phaseTime * 200);
        camera.lookAt(sun.position);
        if (phaseTime > 10) {
          gameState = 5; phaseTime = 0; countdown = 3.0;
          setMessage('3');
          setPhase(PHASES[5]);
        }
      } else if (gameState === 5) {
        camera.lookAt(sun.position);
        const target = planets.earth.position.clone().add(new THREE.Vector3(0, 30, 80));
        camera.position.lerp(target, 0.02);
        if (countdown > 0) {
          countdown -= delta;
          if (countdown <= 0) { setMessage(''); countdown = 0; }
          else setMessage(String(Math.ceil(countdown)));
        }
      }

      if (gameState >= 4) {
        PLANETS.forEach((p) => {
          const angle = time * p.speed;
          planets[p.id].position.set(
            Math.cos(angle) * p.distance, 0, Math.sin(angle) * p.distance,
          );
        });
      }
      if (gameState >= 2 && gameState < 4) {
        starMat.opacity = THREE.MathUtils.lerp(1.0, 0.3, Math.min(phaseTime / 5, 1));
      }
      composer.render();
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      guard.dispose();
      apiRef.current = null;
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  const begin = () => {
    setStarted(true);
    if (apiRef.current) apiRef.current.begin();
    const audio = audioRef.current;
    if (audio && !muted) audio.play().catch(() => {});
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    const audio = audioRef.current;
    if (!audio) return;
    if (next) audio.pause();
    else if (started) audio.play().catch(() => {});
  };

  const hold = (on) => {
    if (apiRef.current) apiRef.current.setAccelerating(on);
  };

  return (
    <main style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: '#000',
      color: '#fff', fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      userSelect: 'none',
    }}>
      <audio ref={audioRef} src={RADIO} preload="none" loop />
      <header style={{
        padding: '14px 16px 8px', textAlign: 'center',
        background: `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.55)), url(${WRAP}-panel.jpg) center/cover`,
        borderBottom: '1px solid rgba(0,255,204,0.4)',
      }}>
        <h1 style={{
          margin: 0, letterSpacing: 2, fontSize: 'clamp(22px, 6.5vw, 38px)',
          textShadow: '0 0 15px #00ffcc',
          backgroundImage: `url(${WRAP}-letter.jpg)`, backgroundSize: 'cover',
          WebkitBackgroundClip: 'text', backgroundClip: 'text', color: '#d8fff4',
        }}>COSMIC GENESIS</h1>
        <p aria-live="polite" style={{
          margin: '4px 0 6px', letterSpacing: 4, fontWeight: 'bold',
          fontSize: 'clamp(14px,4vw,22px)', color: '#00ffcc',
        }}>{started ? phase : 'Hold screen to accelerate the journey'}</p>
      </header>

      <section style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <canvas ref={canvasRef} aria-label="Cosmic Genesis: big bang to solar system"
          onPointerDown={() => hold(true)}
          onPointerUp={() => hold(false)}
          onPointerLeave={() => hold(false)}
          onPointerCancel={() => hold(false)}
          style={{ flex: 1, width: '100%', minHeight: 0, display: 'block', touchAction: 'none' }} />
        <div aria-live="polite" style={{
          minHeight: 58, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 'clamp(34px, 10vw, 56px)', fontWeight: 900, textShadow: '0 0 30px #00ffcc',
        }}>{message}</div>
      </section>

      <nav aria-label="Cosmic Genesis controls" style={{
        display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center',
        padding: '12px 16px calc(12px + env(safe-area-inset-bottom))', flexWrap: 'wrap',
      }}>
        <OrbButton size={80} accent="#00ffcc" art={`${WRAP}-orbs.jpg`}
          ariaLabel={started ? 'Begin expansion again' : 'Begin expansion'} onClick={begin}>
          <span>{started ? 'AGAIN' : 'BEGIN'}</span>
        </OrbButton>
        <OrbButton size={64} accent={muted ? '#ff0055' : '#00ffcc'} art={`${WRAP}-orbs.jpg`}
          active={muted} ariaLabel={muted ? 'Unmute radio' : 'Mute radio'} onClick={toggleMute}>
          <span>{muted ? 'MUTED' : 'SOUND'}</span>
        </OrbButton>
      </nav>
    </main>
  );
}
