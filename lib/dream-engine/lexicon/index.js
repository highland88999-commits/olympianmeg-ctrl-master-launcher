// lib/dream-engine/lexicon/index.js
// The compiled Dream Lexicon: dictionary + translator + math/geometry +
// textures/materials + sounds + sizes, all local. Runtime never searches
// the web; unknown words are reported honestly so the data files can grow.
import { OBJECT_ROWS } from './objects.js';
import { COLORS, MATERIALS, SOUNDS, GEOMETRY, SIZE_WORDS, NUMBER_WORDS } from './materials.js';

export { COLORS, MATERIALS, SOUNDS, GEOMETRY, SIZE_WORDS, NUMBER_WORDS };

function pluralForms(word) {
  const out = new Set([word]);
  if (/[^aeiou]y$/.test(word)) out.add(`${word.slice(0, -1)}ies`);
  else if (/(s|x|z|ch|sh)$/.test(word)) out.add(`${word}es`);
  else out.add(`${word}s`);
  const irregular = { child:'children', man:'men', woman:'women', foot:'feet', tooth:'teeth', goose:'geese', mouse:'mice', sheep:'sheep', fish:'fish', deer:'deer' };
  if (irregular[word]) out.add(irregular[word]);
  return [...out];
}

export const LEXICON = OBJECT_ROWS.map(([word, archetype, w, h, d, material, sound, fr, es]) => ({
  word, archetype, size: [w, h, d], material, sound,
  fr: fr || null, es: es || null,
  geometry: GEOMETRY[archetype] || null,
  surface: MATERIALS[material] || null,
}));

const BY_FORM = new Map();
for (const entry of LEXICON) {
  for (const form of pluralForms(entry.word)) BY_FORM.set(form, entry);
  if (entry.fr) BY_FORM.set(entry.fr.toLowerCase(), entry);
  if (entry.es) BY_FORM.set(entry.es.toLowerCase(), entry);
}

export function lookupWord(token) {
  if (!token) return null;
  const t = token.toLowerCase().replace(/[^a-zà-ÿ-]/g, '');
  return BY_FORM.get(t) || null;
}

export function searchLexicon(query, limit = 24) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return LEXICON.slice(0, limit);
  return LEXICON.filter((e) =>
    e.word.includes(q) || (e.fr && e.fr.includes(q)) || (e.es && e.es.includes(q)) ||
    e.archetype.includes(q) || e.material.includes(q)).slice(0, limit);
}

export const COVERAGE = {
  words: LEXICON.length,
  forms: BY_FORM.size,
  translated: LEXICON.filter((e) => e.fr && e.es).length,
  archetypes: Object.keys(GEOMETRY).length,
  materials: Object.keys(MATERIALS).length,
  colors: Object.keys(COLORS).length,
  sounds: Object.keys(SOUNDS).length,
  sizeWords: Object.keys(SIZE_WORDS).length,
};
