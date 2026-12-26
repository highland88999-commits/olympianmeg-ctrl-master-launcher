// tests/undecided-fixes.test.mjs — Merlin's Dec 26 2026 undecided
// queue, batch 3: small/medium program fixes. Run: node --test
// tests/undecided-fixes.test.mjs (from the repo root).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(repo, rel), 'utf8');

test('loki: sound removed entirely, catalog wraps, orbs upgrade', async () => {
  const illusions = await import('../app/loki/illusions.js');
  assert.equal(illusions.createAudioEngine, undefined, 'no audio engine');
  for (const theme of illusions.THEMES) assert.equal(theme.audio, undefined);
  for (const [k, v] of Object.entries(illusions.LOKI_WRAPS)) {
    assert.ok(existsSync(path.join(repo, 'public', v)), `${k} wrap on disk: ${v}`);
  }
  const page = read('app/loki/page.jsx');
  assert.ok(!/AudioContext|createAudioEngine|toggleMute/.test(page), 'no sound wiring in page');
  assert.ok(/Previous illusion/.test(page) && /Next illusion/.test(page), 'prev/next orbs');
  assert.ok(/Pause the illusion/.test(page), 'pause orb');
  const canvas = read('app/loki/canvas.js');
  assert.ok(/drawMirrored/.test(canvas) && /screen/.test(canvas), 'mirrored emissive wrap in scene');
});

test('mars-moon: bigger moon, jump around the whole of it', async () => {
  const moon = await import('../lib/mars2/moon.js');
  assert.equal(moon.MARS_MOON_RADIUS, 42);
  assert.ok(moon.MARS_MOON_JUMP_SPEED > 3, 'bigger bounce');
  assert.ok(moon.marsMoonGlobalRockPlacements().length >= 100, 'rocks over the whole moon');
  const page = read('app/mars-moon/page.jsx');
  assert.ok(!/\/ 14/.test(page), 'no hardcoded old radius');
  assert.ok(/MARS_MOON_RADIUS/.test(page));
});

test('hitchhikers: info panel 3s then INFO orb', () => {
  const page = read('app/hitchhikers-guide/page.jsx');
  assert.ok(/setTimeout\(\(\) => setInfoOpen\(false\), 3000\)/.test(page), '3 second collapse');
  assert.ok(/label="Info"/.test(page) && /setInfoOpen\(true\)/.test(page), 'INFO orb brings it back');
});

test('olympian-education: static layout, nothing overlaps', async () => {
  const { educationLayout } = await import('../app/olympian-education/curriculum.js');
  for (const [w, h] of [[390, 760], [360, 640], [280, 480], [768, 1024], [1440, 900]]) {
    const L = educationLayout(w, h);
    const big = [L.oracle, ...L.schools];
    for (let i = 0; i < big.length; i++) {
      for (let j = i + 1; j < big.length; j++) {
        const d = Math.hypot(big[i].x - big[j].x, big[i].y - big[j].y);
        assert.ok(d >= big[i].r + big[j].r, `${w}x${h} big orbs ${i}/${j} overlap: ${d} < ${big[i].r + big[j].r}`);
      }
      assert.ok(big[i].x - big[i].r >= 0 && big[i].x + big[i].r <= w, `${w}x${h} orb ${i} off-screen x`);
      assert.ok(big[i].y - big[i].r >= 0 && big[i].y + big[i].r <= h, `${w}x${h} orb ${i} off-screen y`);
    }
    assert.equal(L.lessons.length, 12);
    for (let i = 0; i < L.lessons.length; i++) {
      for (let j = i + 1; j < L.lessons.length; j++) {
        const d = Math.hypot(L.lessons[i].x - L.lessons[j].x, L.lessons[i].y - L.lessons[j].y);
        assert.ok(d >= L.lessons[i].r + L.lessons[j].r, `${w}x${h} lessons ${i}/${j} overlap`);
      }
      const school = L.schools.find((s) => s.id === L.lessons[i].school);
      const d = Math.hypot(L.lessons[i].x - school.x, L.lessons[i].y - school.y);
      assert.ok(d + L.lessons[i].r <= school.r + 1, `${w}x${h} lesson ${i} escapes its school`);
    }
  }
  const page = read('app/olympian-education/page.jsx');
  assert.ok(!/class SchoolOrb|class LessonOrb|resolveCollisions/.test(page), 'physics orbs gone');
  assert.ok(/educationLayout/.test(page), 'static layout wired');
});

test('agent-forge: not a dead end', () => {
  const page = read('app/agent-forge/page.tsx');
  assert.ok(/signedOut/.test(page) && /Sign in/.test(page), 'honest signed-out door');
  assert.ok(/handleDeleteAgent/.test(page) && /delete_agent/.test(page), 'delete wired');
  assert.ok(/exportAgentCard/.test(page), 'agent card export');
  assert.ok(/\/agent-engine/.test(page) && /\/ares/.test(page), 'doors onward');
  assert.ok(/loadError/.test(page), 'load failures surfaced');
});

test('sound-studio: every sound plays, circle play orbs', () => {
  const page = read('app/sound-studio/page.jsx');
  assert.ok(!/createSoundEngine/.test(page), 'not riding the world mute');
  assert.ok(/decodeAudioData/.test(page) && /playProfile/.test(page), 'plays the rendered WAV');
  assert.ok(/borderRadius: '50%'/.test(page), 'plain circle play orbs');
  assert.ok(/playingId/.test(page), 'playing/stop state');
});

test('rogers-arena: wiring finished', () => {
  const page = read('app/rogers-arena/page.jsx');
  assert.ok(/Rogers Arena — \{mode\.label\}/.test(page), 'mode-aware title');
  assert.ok(/pinchRef/.test(page), 'pinch zoom wired');
  assert.ok(/onScore/.test(page) && /scoreboard/i.test(page), 'readable scoreboard HUD');
  assert.ok(/href="\/hockey"/.test(page) && /href="\/persymphony"/.test(page), 'doors to hockey + shows');
  const scene = read('app/rogers-arena/scene.js');
  assert.ok(/onScore/.test(scene), 'scene feeds the same match to the HUD');
});

test('persymphony: full catalog wrap upgrade', () => {
  const page = read('app/persymphony/page.jsx');
  for (const f of ['persymphony-background', 'persymphony-hero', 'persymphony-letter', 'persymphony-orbs', 'persymphony-panel']) {
    assert.ok(page.includes(f), `${f} wired`);
    assert.ok(existsSync(path.join(repo, 'public/textures/tools-creator-media', `${f}.jpg`)), `${f} on disk`);
  }
  assert.ok(/scaleX\(-1\)/.test(page) && /scaleY\(-1\)/.test(page), 'mirrored edges');
  assert.ok(/Persymphony/.test(page), 'letter-filled title');
});

test('attractions: all five gated, waterslide spelling, liberty swap', async () => {
  const { ATTRACTION_PORTALS } = await import('../lib/attractions-complex/portals.js');
  const routes = ATTRACTION_PORTALS.map((p) => p.route);
  assert.deepEqual(new Set(routes).size, routes.length, 'no duplicates');
  for (const r of ['/hall-of-mirrors', '/merry-go-round', '/rollercoaster', '/coney-island', '/water-slide']) {
    assert.ok(routes.includes(r), `${r} through the complex`);
  }
  const cfg = read('next.config.js');
  assert.ok(/source: '\/waterslide'/.test(cfg) && /destination: '\/water-slide'/.test(cfg), 'waterslide redirect');
  const liberty = read('app/statue-of-liberty/page.jsx');
  assert.ok(/href="\/attractions-complex"/.test(liberty), 'liberty rides = attractions complex');
  assert.ok(!/href="\/coney-island"/.test(liberty), 'no direct coney door left there');
});

test('ghost-rider: label lifted clear of the rider', () => {
  const world = read('app/ghost-rider/world3d.js');
  assert.ok(/position=\{\[0, 7\.6, 0\]\}/.test(world), 'label at 7.6');
  assert.ok(!/position=\{\[0, 4\.8, 0\]\}/.test(world), 'old on-rider height gone');
});

test('cerberus: local-first, no external HDR/proxy, orbs + wraps', () => {
  const store = read('store/cerberus/useCerberusStore.ts');
  assert.ok(/cerberus-nodes-v1/.test(store) && /loadLocalNodes/.test(store), 'device storage');
  assert.ok(/storageMode/.test(store) && /notice/.test(store), 'honest storage label');
  const page = read('app/cerberus/page.tsx');
  assert.ok(!/Environment preset/.test(page), 'no external HDR');
  assert.ok(/cerberus-background/.test(page), 'background wrap');
  const hud = read('components/cerberus/CyberHUD.tsx');
  assert.ok(/cerberus-orbs/.test(hud) && /cerberus-letter/.test(hud), 'orb faces + letter title');
  const frame = read('components/cerberus/Holoframe.tsx');
  assert.ok(!/api\.allorigins\.win/.test(frame), 'no external proxy');
});

test('planet-x: the planet wears its wrap', () => {
  const page = read('app/planet-x/page.jsx');
  assert.ok(/paintPlanetWrap/.test(page), 'wrap painted on the disc');
  assert.ok(/planet-x-orbs/.test(page) && /planet-x-letter/.test(page), 'catalog wraps wired');
  assert.ok(existsSync(path.join(repo, 'public/textures/worlds-solar-planets/planet-x-orbs.jpg')));
});
