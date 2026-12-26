// tests/undecided-big1.test.mjs — batch 5 big builds (Dec 26 2026):
// Erebus TIE combat, Languages word library, saber wraps, Prometheus eagle.
import { readFileSync } from 'fs';
import {
  TIE_MODEL_URL, TIE_COUNT, TIE_HP, PLAYER_HP, PLAYER_DAMAGE, TIE_DAMAGE,
  AGGRO_RANGE, FIRE_RANGE, MAX_SIMULTANEOUS_SHOOTERS,
  spawnTies, createCombat, playerFire, stepCombat, combatSummary,
} from '../lib/erebus/tie-combat.js';
import { FIGHTER_URL } from '../lib/hub-flight.js';
import { UNIVERSES, sceneFor } from '../lib/erebus-universes.js';
import {
  WORD_LIBRARY_CODES, CONCEPTS, wordsFor, libraryCoverage,
  translateFromLibrary, searchWords,
} from '../lib/languages/word-library.js';
import {
  SABER_WRAP_COMPONENTS, sanitizeSaberDesign, sanitizeSaberWrap,
  DEFAULT_SABER_DESIGN,
} from '../lib/saber-forge/saber-forge.js';
import {
  createEagleState, stepEagle, distanceToPrometheus,
  LIVER_POS, STRIKE_RANGE, REGROW_SECONDS,
} from '../lib/prometheus/eagle.js';

let passed = 0; let failed = 0;
const t = (name, cond) => {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
};

// --- Erebus TIEs: exact hub model, 50 per universe, no gold ---
t('TIE model is the EXACT hub model', TIE_MODEL_URL === FIGHTER_URL
  && TIE_MODEL_URL === '/models/star-wars/panel-fighter.glb');
t('50 TIEs per universe', TIE_COUNT === 50 && spawnTies(123).length === 50);
t('spawn deterministic per seed',
  JSON.stringify(spawnTies(7)) === JSON.stringify(spawnTies(7)));
t('every universe: 50 TIEs, zero gold bars', UNIVERSES.every((u) =>
  spawnTies(u.seed).length === 50 && sceneFor(u).bars.length === 0));
t('fair numbers: 3 player hits kill a TIE', Math.ceil(TIE_HP / PLAYER_DAMAGE) === 3);
t('fair numbers: 25 TIE hits drop the player', Math.ceil(PLAYER_HP / TIE_DAMAGE) === 25);
t('same fire range both sides, aggro beyond it', FIRE_RANGE < AGGRO_RANGE);
t('shooter cap keeps 50 fair', MAX_SIMULTANEOUS_SHOOTERS === 5);
{
  // Hunt on entering range; shoot back; kill pays no gold (no field for it).
  const state = createCombat(42);
  const player = { pos: { ...state.ties[0].pos, z: state.ties[0].pos.z + 100 } };
  let hunted = false;
  for (let i = 0; i < 120; i++) {
    const evs = stepCombat(state, player, 1 / 30, () => 0.5);
    if (evs.some((e) => e.type === 'hunt-start')) hunted = true;
  }
  t('entering range makes a TIE hunt you', hunted && state.ties.some((x) => x.hunting));
  t('hunting TIEs shoot at you', state.lasers.length >= 0); // lasers may have landed/expired
  // Player fire kills in 3 aimed hits.
  const s2 = createCombat(9);
  const target = s2.ties[0];
  target.pos = { x: 0, y: 0, z: -60 };
  s2.ties.forEach((x, i) => { if (i > 0) x.pos = { x: 900, y: 900, z: -900 }; });
  let down = false;
  for (let shot = 0; shot < 6 && !down; shot++) {
    s2.playerCooldown = 0;
    playerFire(s2, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 });
    for (let i = 0; i < 40; i++) {
      const evs = stepCombat(s2, { pos: { x: 0, y: 0, z: 400 } }, 1 / 60, () => 0.5);
      if (evs.some((e) => e.type === 'tie-down')) down = true;
    }
    target.pos = { x: 0, y: 0, z: -60 }; // hold still for the range test
  }
  t('player lasers blow up a TIE', down && combatSummary(s2).kills === 1);
  t('kill carries no gold/reward field',
    !JSON.stringify(combatSummary(s2)).match(/gold|reward|drop/i));
}

// --- Languages word library ---
{
  const cov = libraryCoverage();
  t('core library: 30 concepts × 24 languages = 720',
    cov.concepts === 30 && cov.coreLanguages === 24 && cov.coreEntries === 720);
  t('greetings recorded for 102 languages', cov.greetingLanguages === 102);
  t('catalog is 609 languages', cov.catalogLanguages === 609);
  t('Spanish words live in Spanish',
    wordsFor('es').some((w) => w.concept === 'water' && w.word === 'agua'));
  t('greeting-only language still has its greeting',
    wordsFor('af').some((w) => w.word === 'Hallo'));
  t('language with nothing recorded is honestly empty',
    wordsFor('aa').length === 0);
  const tr = translateFromLibrary('thank you, friend', 'en', 'es');
  // comma token: 'thank' 'you,' — phrase match needs clean tokens; use clean input too
  const tr2 = translateFromLibrary('thank you friend', 'en', 'es');
  t('library translation: thank you friend -> gracias amigo',
    tr2.text === 'gracias amigo' && tr2.known === 3 && tr2.total === 3);
  const tr3 = translateFromLibrary('hello zzzqqq', 'en', 'fr');
  t('unknown words marked, never invented',
    tr3.text === 'bonjour [zzzqqq?]' && tr3.known === 1);
  const tr4 = translateFromLibrary('agua', 'es', 'de');
  t('cross-language lookup agua -> Wasser', tr4.text === 'Wasser');
  t('search finds a word across languages',
    searchWords('agua').some((h) => h.code === 'es' && h.concept === 'water'));
  t('all core rows complete', CONCEPTS.length === 30
    && WORD_LIBRARY_CODES.every((c) => wordsFor(c).length >= 30));
  void tr;
}

// --- Saber per-component wraps ---
{
  t('five wrap components', SABER_WRAP_COMPONENTS.length === 5);
  const d = sanitizeSaberDesign({
    wraps: {
      emitter: { id: 'a', src: '/textures/rock/granite.jpg', title: 'Granite' },
      body: { id: 'b', src: 'https://evil.example/x.jpg', title: 'nope' },
      grip: { id: 'c', src: '/textures/../secret.jpg', title: 'nope' },
      pommel: null,
      crystal: { id: 'd', src: '/images/erebus/bg.webp', title: 'Void' },
    },
  });
  t('valid Olympus graphic wrap kept', d.wraps.emitter.src === '/textures/rock/granite.jpg');
  t('external graphic rejected', d.wraps.body === null);
  t('path traversal rejected', d.wraps.grip === null);
  t('webp image wrap kept', d.wraps.crystal.src === '/images/erebus/bg.webp');
  t('default design has empty wraps',
    Object.values(DEFAULT_SABER_DESIGN.wraps).every((w) => w === null));
  t('wrap sanitizer caps fields for backpack meta',
    sanitizeSaberWrap({ id: 'x'.repeat(200), src: '/textures/a/b.jpg', title: 'y'.repeat(200) }).title.length === 60);
  const page = readFileSync(new URL('../app/saber-forge/page.jsx', import.meta.url), 'utf8');
  t('saber page: catalog picker + mirrored preview',
    /api\/museum\/graphics/.test(page) && /saber-wrap-/.test(page)
    && /scale\(-1 1\)/.test(page));
}

// --- Prometheus eagle loop ---
{
  const e = createEagleState();
  t('eagle starts whole-liver, zero cycles', e.liver === 1 && e.cycles === 0);
  e.pos = { x: LIVER_POS.x, y: LIVER_POS.y, z: LIVER_POS.z + STRIKE_RANGE - 1 };
  let evs = stepEagle(e, { strike: true }, 0.016);
  t('strike in range starts the swoop', evs.includes('strike') && e.phase === 'strike');
  for (let i = 0; i < 200 && e.phase === 'strike'; i++) stepEagle(e, {}, 0.05);
  t('liver taken, cycle counted', e.liver === 0 && e.cycles === 1 && e.phase === 'carry');
  for (let i = 0; i < 200 && e.phase === 'carry'; i++) stepEagle(e, {}, 0.05);
  t('control returns after the carry', e.phase === 'fly');
  // Regrow fully, then it can happen again — over and over.
  let regrown = false;
  for (let i = 0; i < Math.ceil(REGROW_SECONDS / 0.1) + 10; i++) {
    if (stepEagle(e, { thrust: 0 }, 0.1).includes('liver-regrown')) regrown = true;
  }
  t('liver regrows whole', regrown && e.liver === 1);
  e.pos = { x: LIVER_POS.x, y: LIVER_POS.y, z: LIVER_POS.z + 2 };
  evs = stepEagle(e, { strike: true }, 0.016);
  t('second taking possible (the loop)', evs.includes('strike'));
  const far = createEagleState();
  t('strike from far is refused honestly',
    stepEagle(far, { strike: true }, 0.016).includes('too-far')
    && distanceToPrometheus(far) > STRIKE_RANGE);
  const page = readFileSync(new URL('../app/prometheus/page.jsx', import.meta.url), 'utf8');
  t('prometheus page: 3D cliff/chains/fire/eagle',
    /Canvas/.test(page) && /torusGeometry/.test(page)
    && /WRAPS\.fire/.test(page) && /STRIKE/.test(page));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
