// lib/dream-engine/parser.js
// Local prompt -> scene parser. Reads only the compiled lexicon in
// lib/dream-engine/lexicon/ — no web, no API key, instant. Anything it
// does not know is returned in `unknown` so coverage stays honest and
// the data files can be expanded word by word.
import { lookupWord, COLORS, MATERIALS, SIZE_WORDS, NUMBER_WORDS, COVERAGE } from './lexicon/index.js';
import { normalizeScene, DEFAULT_ENVIRONMENT } from './schema.js';

const STOP = new Set(('i me my we our you your he she it they them the a an and or but of in on at to from with without ' +
  'was were is are be been being had has have do did done will would could should may might ' +
  'there here where when what who how all any some no not very so too just then than that this these those ' +
  'into onto over under above below beside between through across around behind front near far left right ' +
  'dream dreamed dreaming night day sky ground make made makes add remove put place standing stood sitting ' +
  'walking walk walked running fell falling floating floated glowing shining turning slowly slowly- ' +
  'every each other another same own once again away back down up out off about like as if while ' +
  'childhood home- opened opens opening led leads nowhere everywhere somewhere something anything ' +
  'de la le les un une des et est dans sur avec pour du au aux el los las una unos unas y en con por para del al').split(/\s+/));

const ENV_WORDS = [
  { re: /\b(night|midnight|dark|darkness|starry|stars)\b/, env: { skyColor:'#0b1026', fogColor:'#131038', groundColor:'#1b1440', lightColor:'#cfd8ff', lightIntensity:0.8, ambient:0.3, timeOfDay:'deep night', particles:'stars', particleColor:'#cfd8ff' } },
  { re: /\b(dawn|sunrise|morning)\b/, env: { skyColor:'#f2b8a0', fogColor:'#e8a8b8', groundColor:'#4a3a5e', lightColor:'#ffd9a8', lightIntensity:1.5, ambient:0.55, timeOfDay:'liquid dawn', particles:'dust', particleColor:'#ffe9c8' } },
  { re: /\b(dusk|sunset|evening|twilight)\b/, env: { skyColor:'#3a2a6e', fogColor:'#5e3a6e', groundColor:'#2c2358', lightColor:'#ffb35c', lightIntensity:1.2, ambient:0.4, timeOfDay:'eternal dusk', particles:'sparks', particleColor:'#ffd98a' } },
  { re: /\b(day|daylight|noon|sunny|bright)\b/, env: { skyColor:'#87b8e8', fogColor:'#b8d4f0', groundColor:'#4a7a52', lightColor:'#fff4d8', lightIntensity:1.9, ambient:0.8, timeOfDay:'bright day', particles:'dust', particleColor:'#ffffff' } },
  { re: /\b(sea|ocean|lake|water|underwater|river|lagoon|harbour|harbor)\b/, env: { groundType:'water', groundColor:'#1e4a7a' } },
  { re: /\b(desert|dunes|sand|sandy)\b/, env: { groundType:'dunes', groundColor:'#c8a468' } },
  { re: /\b(void|abyss|nothingness|space|cosmos)\b/, env: { groundType:'void', groundColor:'#07050f', particles:'stars' } },
  { re: /\b(snow|snowing|winter|frozen|ice|icy)\b/, env: { groundColor:'#d8e4f0', particles:'snow', particleColor:'#ffffff' } },
  { re: /\b(petals|blossom|spring|garden)\b/, env: { particles:'petals', particleColor:'#f2b8d0' } },
  { re: /\b(fire|flame|embers|sparks|volcano|lava)\b/, env: { particles:'sparks', particleColor:'#ffb35c' } },
  { re: /\b(fog|mist|foggy|misty)\b/, env: { fogDensity:0.035 } },
];

function tokens(text) {
  return (text || '').toLowerCase().replace(/[“”"]/g, ' ').split(/[^a-zà-ÿ0-9-]+/).filter(Boolean);
}
function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function slotPosition(i, total, hint) {
  if (hint === 'left') return [-9 - seeded(i) * 4, 0, -10 - seeded(i + 9) * 6];
  if (hint === 'right') return [9 + seeded(i) * 4, 0, -10 - seeded(i + 9) * 6];
  if (hint === 'behind') return [(seeded(i) - 0.5) * 10, 0, 8 + seeded(i + 3) * 5];
  if (hint === 'above') return [(seeded(i) - 0.5) * 16, 7 + seeded(i + 5) * 6, -14 - seeded(i) * 8];
  if (hint === 'far') return [(seeded(i) - 0.5) * 36, 0, -34 - seeded(i) * 10];
  if (hint === 'near' || hint === 'center') return [(seeded(i) - 0.5) * 6, 0, -7 - seeded(i) * 3];
  const a = (i / Math.max(total, 1)) * Math.PI * 1.5 - Math.PI * 0.75;
  const r = 10 + seeded(i * 3 + 1) * 9;
  return [Math.sin(a) * r, 0, -6 - Math.cos(a) * r * 0.75];
}

export function parseDream(text, opts = {}) {
  const toks = tokens(text);
  const env = { ...DEFAULT_ENVIRONMENT };
  for (const rule of ENV_WORDS) if (rule.re.test((text || '').toLowerCase())) Object.assign(env, rule.env);
  // "violet sky" / "sky of gold": colour word near sky/ground wins
  toks.forEach((t, i) => {
    if (COLORS[t] && t !== 'sky' && toks.slice(Math.max(0, i - 2), i + 3).includes('sky')) { env.skyColor = COLORS[t]; env.fogColor = COLORS[t]; }
    if (COLORS[t] && toks.slice(Math.max(0, i - 2), i + 3).includes('ground')) env.groundColor = COLORS[t];
  });

  const found = [];
  const unknown = [];
  toks.forEach((t, i) => {
    const entry = lookupWord(t);
    const nextEntry = lookupWord(toks[i + 1] || '') || lookupWord(toks[i + 2] || '');
    const adjectiveUse = (SIZE_WORDS[t] || COLORS[t] || MATERIALS[t]) &&
      (nextEntry || ['sky', 'ground'].includes(toks[i + 1]));
    if (entry && !adjectiveUse) {
      const before = toks.slice(Math.max(0, i - 4), i);
      const after = toks.slice(i + 1, i + 4);
      const near = [...before, ...after];
      let count = 1;
      for (const b of before) {
        if (NUMBER_WORDS[b]) count = NUMBER_WORDS[b];
        const n = parseInt(b, 10); if (Number.isFinite(n) && n > 0) count = Math.min(n, 12);
      }
      if (/(s|ies|es)$/.test(t) && count === 1 && !['glass','grass','bus'].includes(t)) count = 3;
      let sizeMul = 1;
      for (const b of near) if (SIZE_WORDS[b]) sizeMul *= SIZE_WORDS[b];
      const colorWord = [...before].reverse().find((b) => COLORS[b]);
      const matWord = near.find((b) => MATERIALS[b]);
      const hint = near.find((b) => ['left','right','behind','above','far','near','center','centre'].includes(b));
      found.push({
        entry, count: Math.min(count, 12), sizeMul: Math.min(sizeMul, 5),
        color: colorWord ? COLORS[colorWord] : null,
        material: matWord || entry.material,
        hint: hint === 'centre' ? 'center' : hint,
        float: near.some((b) => ['floating','hovering','flying','weightless','falling'].includes(b)) ||
          ['cloud','moon','sun','star','rainbow','floating-rock'].includes(entry.archetype),
        spin: near.some((b) => ['spinning','turning','rotating'].includes(b)) ||
          ['ring','crystal','moon'].includes(entry.archetype),
        glow: near.some((b) => ['glowing','shining','bright','lit','burning'].includes(b)),
        melting: near.includes('melting') || near.includes('melted'),
      });
    } else if (!STOP.has(t) && !COLORS[t] && !MATERIALS[t] && !SIZE_WORDS[t] && !NUMBER_WORDS[t] && t.length > 2 && !/^\d+$/.test(t)) {
      if (!unknown.includes(t)) unknown.push(t);
    }
  });

  const objects = [];
  found.forEach((f, i) => {
    const surf = MATERIALS[f.material] || MATERIALS.stone;
    const [w, h, d] = f.entry.size;
    const unit = Math.max(w, h, d) > 20 ? 0.32 : 1; // mountains stay dream-sized, not map-sized
    const scale = [
      Math.max(0.15, w * 0.32 * f.sizeMul * unit * 3),
      Math.max(0.15, h * 0.32 * f.sizeMul * (f.melting ? 0.55 : 1) * unit * 3),
      Math.max(0.15, d * 0.32 * f.sizeMul * unit * 3),
    ];
    const pos = slotPosition(i, found.length, f.hint);
    if (f.float) pos[1] = Math.max(pos[1], 2.5 + seeded(i + 20) * 4);
    objects.push({
      type: f.entry.archetype, label: f.entry.word, sound: f.entry.sound,
      position: pos, scale, rotationY: seeded(i * 7) * Math.PI * 2,
      color: f.color || surf.color, roughness: surf.roughness, metalness: surf.metalness,
      emissive: f.glow ? (f.color || surf.color) : (surf.emissive || '#000000'),
      emissiveIntensity: f.glow ? 1.1 : (surf.emissiveIntensity || 0),
      float: f.float, spin: f.spin ? 'slow' : 'none',
      cluster: f.count > 1 ? { count: f.count, spread: 5 + f.count } : undefined,
    });
  });

  const names = [...new Set(found.map((f) => f.entry.word))];
  const scene = normalizeScene({
    environment: env,
    objects: objects.length ? objects : undefined,
    mood: {
      label: names.length ? `Dream of ${names.slice(0, 2).join(' and ')}`.slice(0, 48) : 'The Threshold',
      reading: names.length
        ? `Built on this device from your words: ${names.join(', ')}. No web, no waiting.`
        : 'No known words yet — try naming things: a castle, a red dragon, three golden keys.',
    },
  });
  // normalizeScene drops label/sound; re-attach by index for UI + sound
  scene.objects.forEach((o, i) => {
    const src = objects[Math.min(i, objects.length - 1)];
    if (src && !o.label) { o.label = src.label; o.sound = src.sound; }
  });
  return { scene, matched: names, unknown: unknown.slice(0, 24), coverage: COVERAGE, local: true };
}

export function directDream(instruction, currentScene) {
  const text = (instruction || '').toLowerCase();
  const scene = normalizeScene(currentScene);
  const toks = tokens(text);
  const colorWord = toks.find((t) => COLORS[t] && t !== 'sky' && t !== 'ground');
  if (/\b(clear|empty|start over|remove everything)\b/.test(text)) {
    scene.objects = [];
    return { scene, matched: [], unknown: [], note: 'Dream cleared.', local: true };
  }
  if (colorWord && /\bsky\b/.test(text)) {
    scene.environment.skyColor = COLORS[colorWord];
    scene.environment.fogColor = COLORS[colorWord];
    return { scene, matched: ['sky'], unknown: [], note: `Sky is now ${colorWord}.`, local: true };
  }
  if (colorWord && /\bground\b/.test(text)) {
    scene.environment.groundColor = COLORS[colorWord];
    return { scene, matched: ['ground'], unknown: [], note: `Ground is now ${colorWord}.`, local: true };
  }
  const remove = /\b(remove|delete|take away|get rid of)\b/.test(text);
  const entries = toks.map(lookupWord).filter(Boolean);
  if (remove && entries.length) {
    const words = new Set(entries.map((e) => e.word));
    const before = scene.objects.length;
    scene.objects = scene.objects.filter((o) => !words.has(o.label) && !entries.some((e) => e.archetype === o.type && !o.label));
    return { scene, matched: [...words], unknown: [], note: `Removed ${before - scene.objects.length} form(s).`, local: true };
  }
  if (/\b(bigger|larger|grow)\b/.test(text) || /\b(smaller|shrink)\b/.test(text)) {
    const mul = /\b(bigger|larger|grow)\b/.test(text) ? 1.5 : 0.66;
    scene.objects = scene.objects.map((o) => ({ ...o, scale: o.scale.map((v) => Math.min(40, Math.max(0.1, v * mul))) }));
    return { scene, matched: [], unknown: [], note: mul > 1 ? 'Everything grew.' : 'Everything shrank.', local: true };
  }
  // default: add whatever was named, keep the rest of the dream
  const added = parseDream(instruction);
  if (added.matched.length) {
    scene.objects = [...scene.objects, ...added.scene.objects].slice(-60);
    return { scene, matched: added.matched, unknown: added.unknown, note: `Added ${added.matched.join(', ')}.`, local: true };
  }
  // environment-only instruction ("make it night", "add snow")
  const envOnly = parseDream(instruction);
  Object.assign(scene.environment, envOnly.scene.environment);
  return { scene, matched: [], unknown: added.unknown, note: 'The air of the dream changed.', local: true };
}
