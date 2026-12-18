// lib/model-generator/model.js
// Model Generator brain: prompt -> real object(s) from the compiled Dream
// Lexicon (dictionary + sizes + materials + geometry), never a random
// wireframe. "Dump truck" is a vehicle, "eagle" a creature, "cathedral" a
// castle. Unknown words are named honestly. Glow and light-source are
// separate toggles (god-planet style): glow makes the object itself shine;
// light adds a sun object that lights the scene around it.
import { parseDream } from '../dream-engine/parser.js';
import { lookupWord, GEOMETRY, MATERIALS, COVERAGE } from '../dream-engine/lexicon/index.js';

export { COVERAGE };

const CENTER = [0, 0, -6]; // DreamScene orbit target is (0,3,-6)

export function planModel(prompt, { glow = false, lightSource = false } = {}) {
  const text = String(prompt || '').trim();
  const parsed = parseDream(text || 'crystal');
  let objects = parsed.scene.objects.filter((o) => o.label);
  const matched = parsed.matched;
  const fallback = objects.length === 0;
  if (fallback) {
    objects = [{ type: 'crystal', label: 'crystal', position: [0, 0, -6], scale: [3, 5, 3],
      rotationY: 0, color: '#9fdcff', roughness: 0.1, metalness: 0.1,
      emissive: '#2b7fff', emissiveIntensity: 0.55, float: false, spin: 'slow' }];
  }
  // Fit the whole model into view: biggest dimension ~9 units, centred.
  const maxDim = Math.max(...objects.flatMap((o) => o.scale), 1);
  const fit = Math.min(2.2, 9 / maxDim);
  const n = objects.length;
  const placed = objects.map((o, i) => {
    const scale = o.scale.map((s) => Math.max(0.4, s * fit));
    return {
      ...o,
      scale,
      position: [CENTER[0] + (i - (n - 1) / 2) * Math.min(7, 3 + scale[0]), o.float ? 3.2 : 0, CENTER[2]],
      emissive: glow ? (o.emissive !== '#000000' ? o.emissive : o.color) : o.emissive,
      emissiveIntensity: glow ? Math.max(o.emissiveIntensity || 0, 1.15) : (o.emissiveIntensity || 0),
    };
  });
  const env = { ...parsed.scene.environment };
  if (lightSource) {
    // A real light-source object, separate from glow: a small sun above the
    // model that raises scene light the way god-planet portals do.
    placed.push({ type: 'sun', label: 'light source', position: [0, 9.5, CENTER[2] - 2],
      scale: [2.2, 2.2, 2.2], rotationY: 0, color: '#ffe9a8', roughness: 0.3, metalness: 0,
      emissive: '#ffd98a', emissiveIntensity: 1.8, float: true, spin: 'slow' });
    env.lightIntensity = Math.max(env.lightIntensity || 1, 2.1);
    env.ambient = Math.max(env.ambient || 0.4, 0.65);
    env.lightColor = '#ffe9c8';
  }
  const specs = matched.map((word) => {
    const e = lookupWord(word);
    if (!e) return null;
    return { word: e.word, archetype: e.archetype, sizeM: e.size, material: e.material,
      surface: MATERIALS[e.material] || null, geometry: GEOMETRY[e.archetype] || null,
      fr: e.fr, es: e.es };
  }).filter(Boolean);
  return {
    prompt: text, matched, unknown: parsed.unknown, fallback, specs,
    glow: !!glow, lightSource: !!lightSource,
    scene: { environment: env, objects: placed, mood: parsed.scene.mood },
  };
}

/** Ready-to-send prompt for the user's own Muse: make a graphic wrap that
 *  matches this model, using the lexicon specs so the art fits the object. */
export function buildMuseWrapPrompt(plan) {
  const lines = [
    'Make me one seamless graphic wrap texture for a 3D model in Olympus.',
    `The model is: ${plan.prompt || plan.matched.join(', ')}`,
  ];
  for (const s of plan.specs) {
    lines.push(`- ${s.word}: ${s.archetype} shape${s.geometry ? ` (${s.geometry.parts.join(', ')})` : ''}, real size about ${s.sizeM.join(' x ')} metres, surface ${s.material}${s.surface ? ` (${s.surface.pattern})` : ''}.`);
  }
  if (plan.glow) lines.push('- The object glows from within, so the wrap should carry its own light.');
  if (plan.lightSource) lines.push('- A small sun lights it from above, warm gold light.');
  lines.push('Rules: square 1024x1024, seamless tile mirrored on every edge so it wraps with no seams, original art only, no text, no logos, no watermarks, no magenta (magenta means "wrap me" in Olympus).');
  lines.push('When it is done I will upload it back into the Model Generator and it becomes the model\'s skin.');
  return lines.join('\n');
}

/** Honest OBJ: one labelled box per object at its real fitted size. */
export function modelToObj(plan) {
  const out = ['# Olympus Model Generator', `# prompt: ${plan.prompt}`];
  let base = 1;
  for (const o of plan.scene.objects) {
    const [w, h, d] = o.scale.map((s) => s / 2);
    const [cx, cy, cz] = o.position;
    out.push(`o ${o.label || o.type}`);
    for (const [x, y, z] of [[-w,0,-d],[w,0,-d],[w,0,d],[-w,0,d],[-w,h*2,-d],[w,h*2,-d],[w,h*2,d],[-w,h*2,d]]) {
      out.push(`v ${(cx + x).toFixed(3)} ${(cy + y).toFixed(3)} ${(cz + z).toFixed(3)}`);
    }
    for (const f of [[1,2,3,4],[5,8,7,6],[1,5,6,2],[2,6,7,3],[3,7,8,4],[4,8,5,1]]) {
      out.push(`f ${f.map((i) => i + base - 1).join(' ')}`);
    }
    base += 8;
  }
  return out.join('\n');
}
