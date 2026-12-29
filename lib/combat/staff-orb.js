// lib/combat/staff-orb.js — WIZARD STAFF ELEMENTAL ORB WRAPS
// + EFFECTS (Merlin, Dec 28 2026 late: "The orb powers of
// elemental value that affect the wizard staff — these
// elements need wraps for the orbs and an effect?").
//
// The orb seated on the wizard staff was a plain wood ball.
// Now it wears its element: each of the seven multiverse orb
// elements (acid, fire, lightning, poison, shadow, sand,
// frost — lib/combat/elemental-attunement.js) gets its own
// procedural wrap graphic (mirrored every edge, one cached
// load per element, same logic every staff instance) AND its
// own living effect around the orb:
//   fire      flames licking upward, fast warm pulse
//   frost     crystals orbiting slow, cold sparkle pulse
//   lightning forks crackling, jittering sparks, strobe pulse
//   poison    venom bubbles rising slow, sickly breathing
//   acid      drips falling off the orb, melt pulse
//   shadow    wisps circling inward, deep slow pulse
//   sand      grit swirling fast around the orb, dry pulse
// Colours mirror ELEMENTAL_ORB_WRAP_SPECS (projectile-wraps)
// so the orb on the staff and the orb it shoots are one
// family — tests pin the base/accent pairs together. The
// target-side effect (burn/venom/chill/...) stays configured
// in lib/combat/elemental-effects.js; this file is the orb's
// own face. A staff with no element (non-wizard hands) wears
// the dormant arcane wrap, dim and slow — never a plain ball,
// never an invented element.
//
// The orb answers the form: cast tiers from the staff combo
// (conviction STAFF_CAST_TIERS) swell the orb and its glow —
// bolt is the resting cast, master-storm is the biggest.
// Numbers derived, Merlin to ratify by phone.

export const STAFF_ORB_ELEMENTS = Object.freeze([
  'acid', 'fire', 'lightning', 'poison', 'shadow', 'sand', 'frost',
]);

export const STAFF_ORB_WRAPS = Object.freeze({
  fire: Object.freeze({
    element: 'fire', label: 'Fire orb', pattern: 'flames',
    base: '#331106', accent: '#ff6a22', core: '#ffd23c',
    effect: Object.freeze({
      kind: 'flames', label: 'Flames lick up off the orb',
      motion: 'rise', particleCount: 42, particleSpeed: 1.6,
      particleSize: 0.02, glowPulseHz: 2.2, haloOpacity: 0.34, spin: 0.7,
    }),
  }),
  frost: Object.freeze({
    element: 'frost', label: 'Frost orb', pattern: 'crystals',
    base: '#0a2430', accent: '#9fd8e8', core: '#eafcff',
    effect: Object.freeze({
      kind: 'crystals', label: 'Ice crystals orbit the orb, sparkling',
      motion: 'orbit', particleCount: 30, particleSpeed: 0.5,
      particleSize: 0.016, glowPulseHz: 0.8, haloOpacity: 0.26, spin: 0.35,
    }),
  }),
  lightning: Object.freeze({
    element: 'lightning', label: 'Lightning orb', pattern: 'forks',
    base: '#2b2606', accent: '#ffe14d', core: '#fffbe0',
    effect: Object.freeze({
      kind: 'forks', label: 'Forks crackle and sparks jitter around the orb',
      motion: 'jitter', particleCount: 36, particleSpeed: 3.2,
      particleSize: 0.014, glowPulseHz: 5.0, haloOpacity: 0.3, spin: 1.4,
    }),
  }),
  poison: Object.freeze({
    element: 'poison', label: 'Poison orb', pattern: 'bubbles',
    base: '#22082b', accent: '#c06ae0', core: '#7dff6a',
    effect: Object.freeze({
      kind: 'bubbles', label: 'Venom bubbles rise slow off the orb',
      motion: 'rise-slow', particleCount: 26, particleSpeed: 0.45,
      particleSize: 0.022, glowPulseHz: 0.6, haloOpacity: 0.3, spin: 0.3,
    }),
  }),
  acid: Object.freeze({
    element: 'acid', label: 'Acid orb', pattern: 'drips',
    base: '#1d2b08', accent: '#8fd43a', core: '#eaffb0',
    effect: Object.freeze({
      kind: 'drips', label: 'Acid drips fall off the orb, melting',
      motion: 'fall', particleCount: 30, particleSpeed: 0.9,
      particleSize: 0.018, glowPulseHz: 1.1, haloOpacity: 0.28, spin: 0.45,
    }),
  }),
  shadow: Object.freeze({
    element: 'shadow', label: 'Shadow orb', pattern: 'wisps',
    base: '#0c0c12', accent: '#8a8a9a', core: '#c9b8ff',
    effect: Object.freeze({
      kind: 'wisps', label: 'Shadow wisps circle inward, feeding the orb',
      motion: 'inward', particleCount: 34, particleSpeed: 0.8,
      particleSize: 0.024, glowPulseHz: 0.5, haloOpacity: 0.38, spin: -0.6,
    }),
  }),
  sand: Object.freeze({
    element: 'sand', label: 'Sand orb', pattern: 'swirl',
    base: '#2b2110', accent: '#e8c87a', core: '#fff0c0',
    effect: Object.freeze({
      kind: 'swirl', label: 'Grit swirls fast around the orb',
      motion: 'swirl', particleCount: 48, particleSpeed: 2.4,
      particleSize: 0.012, glowPulseHz: 1.6, haloOpacity: 0.24, spin: 2.0,
    }),
  }),
});

/** No element in these hands: dormant arcane, dim + slow. */
export const STAFF_ORB_DORMANT = Object.freeze({
  element: null, label: 'Dormant orb', pattern: 'runes',
  base: '#241033', accent: '#c084fc', core: '#e9d5ff',
  effect: Object.freeze({
    kind: 'runes', label: 'Dormant runes breathe slow',
    motion: 'orbit', particleCount: 16, particleSpeed: 0.3,
    particleSize: 0.014, glowPulseHz: 0.4, haloOpacity: 0.18, spin: 0.25,
  }),
});

export function isStaffOrbElement(element) {
  return STAFF_ORB_ELEMENTS.includes(element);
}

/** Wrap spec for an element; unknown/none = dormant, honestly. */
export function staffOrbWrap(element) {
  return isStaffOrbElement(element) ? STAFF_ORB_WRAPS[element] : STAFF_ORB_DORMANT;
}

/** Cast tier -> orb swell (conviction STAFF_CAST_TIERS + ward). */
export const STAFF_ORB_TIER_SCALE = Object.freeze({
  ward: 0.9, bolt: 1, rune: 1.15, splash: 1.25, expert: 1.4, 'master-storm': 1.6,
});

export function staffOrbTierScale(tier) {
  return STAFF_ORB_TIER_SCALE[tier] ?? 1;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * The orb's living state at time tS: swell from the cast tier,
 * glow breathing at the element's own pulse rate, halo and
 * particle drive. Pure — hosts apply it, tests pin it.
 */
export function staffOrbPulse(element, tier = 'bolt', tS = 0) {
  const wrap = staffOrbWrap(element);
  const fx = wrap.effect;
  const tierScale = staffOrbTierScale(tier);
  const breathe = 0.5 + 0.5 * Math.sin(tS * fx.glowPulseHz * Math.PI * 2);
  return {
    element: wrap.element,
    pattern: wrap.pattern,
    effectKind: fx.kind,
    scale: tierScale * (1 + breathe * 0.06),
    emissiveIntensity: (0.75 + breathe * 0.65) * (0.7 + tierScale * 0.45),
    haloOpacity: clamp(fx.haloOpacity * (0.65 + breathe * 0.7) * tierScale, 0, 0.85),
    haloScale: tierScale * (1.45 + breathe * 0.25),
    spinY: fx.spin * tierScale,
    particleSpeed: fx.particleSpeed * (0.6 + tierScale * 0.55),
    particleCount: fx.particleCount,
  };
}

/**
 * Paint one element's wrap. Drawn symmetric left/right and
 * worn with MirroredRepeatWrapping, so every edge mirrors —
 * the wrap law. Canvas 2D only; hosts cache the texture.
 */
export function paintStaffOrbWrap(ctx, size, element) {
  const wrap = staffOrbWrap(element);
  const s = size;
  ctx.fillStyle = wrap.base;
  ctx.fillRect(0, 0, s, s);
  // Core glow heart, centre of the wrap.
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s * 0.42);
  g.addColorStop(0, wrap.core);
  g.addColorStop(0.35, wrap.accent);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = wrap.accent;
  ctx.fillStyle = wrap.accent;
  ctx.lineWidth = Math.max(2, s * 0.02);
  const n = 6;
  for (let i = 0; i < n; i += 1) {
    const x = (i + 0.5) * (s / n);
    const mx = s - x; // mirror twin — symmetric by construction
    for (const px of [x, mx]) {
      ctx.beginPath();
      if (wrap.pattern === 'flames') {
        // Licking flame tongues rising.
        ctx.moveTo(px - s * 0.03, s * 0.92);
        ctx.quadraticCurveTo(px - s * 0.05, s * 0.55, px, s * 0.18);
        ctx.quadraticCurveTo(px + s * 0.05, s * 0.55, px + s * 0.03, s * 0.92);
        ctx.stroke();
      } else if (wrap.pattern === 'crystals') {
        // Six-point crystal stars.
        const cy = s * (0.3 + (i % 3) * 0.22);
        for (let k = 0; k < 3; k += 1) {
          const a = (k * Math.PI) / 3;
          ctx.moveTo(px - Math.cos(a) * s * 0.05, cy - Math.sin(a) * s * 0.05);
          ctx.lineTo(px + Math.cos(a) * s * 0.05, cy + Math.sin(a) * s * 0.05);
        }
        ctx.stroke();
      } else if (wrap.pattern === 'forks') {
        // Jagged lightning forks top to bottom.
        let fx2 = px; let fy = s * 0.06;
        ctx.moveTo(fx2, fy);
        for (let k = 0; k < 5; k += 1) {
          fx2 += (k % 2 === 0 ? 1 : -1) * s * 0.035;
          fy += s * 0.17;
          ctx.lineTo(fx2, fy);
        }
        ctx.stroke();
      } else if (wrap.pattern === 'bubbles') {
        // Venom bubbles, three sizes rising.
        for (let k = 0; k < 3; k += 1) {
          ctx.beginPath();
          ctx.arc(px, s * (0.78 - k * 0.26), s * (0.045 - k * 0.01), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (wrap.pattern === 'drips') {
        // Melt drips running down.
        ctx.moveTo(px, s * 0.08);
        ctx.lineTo(px, s * (0.45 + (i % 3) * 0.16));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, s * (0.5 + (i % 3) * 0.16), s * 0.028, 0, Math.PI * 2);
        ctx.fill();
      } else if (wrap.pattern === 'wisps') {
        // Shadow wisps curling inward.
        ctx.arc(s / 2, s / 2, s * (0.14 + i * 0.055),
          (i * Math.PI) / 3, (i * Math.PI) / 3 + Math.PI * 0.9);
        ctx.stroke();
      } else if (wrap.pattern === 'swirl') {
        // Sand swirl bands sweeping around.
        ctx.arc(s / 2, s / 2, s * (0.12 + i * 0.06),
          i * 0.7, i * 0.7 + Math.PI * 1.2);
        ctx.stroke();
      } else {
        // Dormant runes.
        ctx.moveTo(px, s * 0.24);
        ctx.lineTo(px, s * 0.76);
        ctx.lineTo(px + s * 0.04, s * 0.5);
        ctx.stroke();
      }
    }
  }
  return wrap;
}

const textureCache = new Map();

/** One shared wrap load per element, every staff instance. */
export function staffOrbTexture(THREE, element) {
  if (!THREE || typeof document === 'undefined') return null;
  const wrap = staffOrbWrap(element);
  const key = `staff-orb:${wrap.pattern}:${wrap.accent}`;
  if (textureCache.has(key)) return textureCache.get(key);
  try {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    paintStaffOrbWrap(cv.getContext('2d'), 256, element);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(2, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    textureCache.set(key, tex);
    return tex;
  } catch {
    return null; // emissive orb stands, never a hole
  }
}

/**
 * Build the orb group that seats on the staff head: wrapped
 * core, halo shell, orbit ring, and the element's particles.
 * Hosts animate it with animateStaffOrbGroup each frame.
 */
export function buildStaffOrbGroup(THREE, element, opts = {}) {
  const wrap = staffOrbWrap(element);
  const fx = wrap.effect;
  const radius = opts.radius ?? 0.085;
  const group = new THREE.Group();
  group.name = `staff-orb-${wrap.element || 'dormant'}`;

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(wrap.accent),
    emissiveIntensity: 1.1,
    roughness: 0.25, metalness: 0.1, fog: false,
  });
  const tex = staffOrbTexture(THREE, element);
  if (tex) { coreMat.map = tex; coreMat.emissiveMap = tex; coreMat.needsUpdate = true; }
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), coreMat);
  core.name = 'staff-orb-core';
  core.frustumCulled = false;
  group.add(core);

  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(wrap.accent), transparent: true,
    opacity: fx.haloOpacity, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), haloMat);
  halo.name = 'staff-orb-halo';
  halo.frustumCulled = false;
  group.add(halo);

  const ringMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(wrap.core),
    emissive: new THREE.Color(wrap.accent), emissiveIntensity: 0.9,
    roughness: 0.3, metalness: 0.4, fog: false,
  });
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.55, radius * 0.09, 8, 40), ringMat);
  ring.name = 'staff-orb-ring';
  ring.rotation.x = Math.PI / 2.6;
  ring.frustumCulled = false;
  group.add(ring);

  // Element particles in a shell around the orb.
  const count = fx.particleCount;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    // Deterministic golden-spiral shell — same orb every load.
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = i * 2.399963;
    seeds[i * 3] = Math.cos(theta) * r;
    seeds[i * 3 + 1] = y;
    seeds[i * 3 + 2] = Math.sin(theta) * r;
    positions[i * 3] = seeds[i * 3] * radius * 1.7;
    positions[i * 3 + 1] = seeds[i * 3 + 1] * radius * 1.7;
    positions[i * 3 + 2] = seeds[i * 3 + 2] * radius * 1.7;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: new THREE.Color(wrap.core), size: fx.particleSize,
    transparent: true, opacity: 0.9, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  const particles = new THREE.Points(pGeo, pMat);
  particles.name = 'staff-orb-particles';
  particles.frustumCulled = false;
  group.add(particles);

  group.userData.staffOrb = {
    element: wrap.element, radius, core, halo, ring, particles, seeds,
  };
  return group;
}

/** Advance the orb's effect one frame. dt seconds, tS clock. */
export function animateStaffOrbGroup(group, tier = 'bolt', tS = 0, dt = 0.016) {
  const u = group && group.userData ? group.userData.staffOrb : null;
  if (!u) return null;
  const wrap = staffOrbWrap(u.element);
  const fx = wrap.effect;
  const pulse = staffOrbPulse(u.element, tier, tS);
  u.core.scale.setScalar(pulse.scale);
  u.core.rotation.y += pulse.spinY * dt;
  u.core.material.emissiveIntensity = pulse.emissiveIntensity;
  u.halo.scale.setScalar(pulse.haloScale);
  u.halo.material.opacity = pulse.haloOpacity;
  u.ring.rotation.z += pulse.spinY * 0.8 * dt;
  u.ring.scale.setScalar(pulse.scale);

  const pos = u.particles.geometry.attributes.position;
  const arr = pos.array;
  const shell = u.radius * 1.7 * pulse.scale;
  const speed = pulse.particleSpeed;
  for (let i = 0; i < fx.particleCount; i += 1) {
    const sx = u.seeds[i * 3]; const sy = u.seeds[i * 3 + 1]; const sz = u.seeds[i * 3 + 2];
    const phase = (tS * speed * 0.22 + i / fx.particleCount) % 1;
    let x = sx * shell; let y = sy * shell; let z = sz * shell;
    if (fx.motion === 'rise' || fx.motion === 'rise-slow') {
      y = -shell + phase * shell * 2.4;
      x *= 1 - phase * 0.45; z *= 1 - phase * 0.45;
    } else if (fx.motion === 'fall') {
      y = shell - phase * shell * 2.4;
    } else if (fx.motion === 'jitter') {
      const j = Math.sin(tS * 37 + i * 12.9898) * shell * 0.35;
      x += j; y += Math.cos(tS * 43 + i * 7.233) * shell * 0.3; z -= j;
    } else if (fx.motion === 'inward') {
      const k = 1.6 - phase * 0.9;
      x *= k; y *= k; z *= k;
    } else if (fx.motion === 'swirl') {
      const a = tS * speed + i * 0.35;
      const rr = shell * (0.75 + 0.35 * Math.sin(i * 1.7 + tS * 2));
      x = Math.cos(a) * rr; z = Math.sin(a) * rr;
      y = sy * shell * 0.55;
    }
    // 'orbit' rides the points rotation below.
    arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
  }
  pos.needsUpdate = true;
  u.particles.rotation.y += (fx.motion === 'orbit' ? speed * 0.6 : speed * 0.15) * dt;
  return pulse;
}

/**
 * Shot origin law (Merlin Dec 28 late): elemental orbs shoot
 * FROM the head of the wizard's staff itself — the seated orb
 * is the source. Hosts publish the staff-orb slot's world
 * position; only when no staff head is known (first frame,
 * staff not seated) does the generic muzzle stand in, so a
 * shot is never lost.
 */
export function staffOrbShotOrigin(staffHead, fallback) {
  const ok = Array.isArray(staffHead) && staffHead.length === 3
    && staffHead.every((n) => Number.isFinite(n));
  return ok ? [staffHead[0], staffHead[1], staffHead[2]] : fallback;
}

/** Point along a staff-orb shot, t 0 at the staff head, 1 at target. */
export function staffOrbShotPoint(from, to, t) {
  const k = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return [
    from[0] + (to[0] - from[0]) * k,
    from[1] + (to[1] - from[1]) * k,
    from[2] + (to[2] - from[2]) * k,
  ];
}
