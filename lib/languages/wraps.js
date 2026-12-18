// lib/languages/wraps.js — flag-collage wrap registry for
// /languages (magenta = wrap me). One collage per language
// family/script region (18 collages) + 3 page surfaces =
// 21 rows, counted honestly — NOT one graphic per language.
// Procedural fallback renders today; returned art from the
// languages-graphics package swaps in per collage. Flags in the
// collages are the flags of countries where those languages are
// spoken. Verify returned files against languages-graphics-map.csv.

export const LANGUAGE_WRAPS = Object.freeze([
  {"id": "collage-latin-world", "surface": "Latin-script world flag collage", "planned_path": "public/textures/languages/collage-latin-world.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Latin-script language countries across Europe, the Americas, Africa and the Pacific, woven into a globe, no text"},
  {"id": "collage-cyrillic", "surface": "Cyrillic world flag collage", "planned_path": "public/textures/languages/collage-cyrillic.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Cyrillic-script countries of Eastern Europe and Central Asia woven into a globe, no text"},
  {"id": "collage-arabic-world", "surface": "Arabic-script world flag collage", "planned_path": "public/textures/languages/collage-arabic-world.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Arabic-script countries across North Africa and the Middle East woven into a globe, no text"},
  {"id": "collage-indic-north", "surface": "North Indic scripts flag collage", "planned_path": "public/textures/languages/collage-indic-north.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Devanagari, Gurmukhi and Gujarati speaking regions woven into a globe, no text"},
  {"id": "collage-indic-east", "surface": "East Indic scripts flag collage", "planned_path": "public/textures/languages/collage-indic-east.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Bengali and Odia speaking regions woven into a globe, no text"},
  {"id": "collage-indic-south", "surface": "South Indic scripts flag collage", "planned_path": "public/textures/languages/collage-indic-south.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Tamil, Telugu, Kannada, Malayalam and Sinhala speaking regions woven into a globe, no text"},
  {"id": "collage-han", "surface": "Han characters flag collage", "planned_path": "public/textures/languages/collage-han.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Han-character countries woven into a globe with brush-stroke swirls, no text"},
  {"id": "collage-japanese", "surface": "Japanese flag collage", "planned_path": "public/textures/languages/collage-japanese.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of Japanese flags and kana-inspired brush swirls woven into a globe, no readable text"},
  {"id": "collage-korean", "surface": "Korean flag collage", "planned_path": "public/textures/languages/collage-korean.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of Korean flags and hangul-inspired geometric swirls woven into a globe, no readable text"},
  {"id": "collage-ethiopic", "surface": "Ethiopic script flag collage", "planned_path": "public/textures/languages/collage-ethiopic.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of Ethiopian and Eritrean flags woven into a globe with Ge ez-inspired pattern, no readable text"},
  {"id": "collage-hebrew", "surface": "Hebrew script flag collage", "planned_path": "public/textures/languages/collage-hebrew.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of Israeli flags and Hebrew-letter-inspired swirls woven into a globe, no readable text"},
  {"id": "collage-greek", "surface": "Greek script flag collage", "planned_path": "public/textures/languages/collage-greek.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of Greek and Cypriot flags woven into a globe with Aegean waves, no text"},
  {"id": "collage-southeast-asia", "surface": "Southeast Asian scripts flag collage", "planned_path": "public/textures/languages/collage-southeast-asia.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Thailand, Laos, Cambodia and Myanmar woven into a globe, no text"},
  {"id": "collage-caucasus", "surface": "Caucasus scripts flag collage", "planned_path": "public/textures/languages/collage-caucasus.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of Armenian and Georgian flags woven into a globe with mountain silhouettes, no text"},
  {"id": "collage-central-asia", "surface": "Central Asian scripts flag collage", "planned_path": "public/textures/languages/collage-central-asia.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from Mongolia and Central Asia woven into a globe with steppe horizon, no text"},
  {"id": "collage-himalaya", "surface": "Himalayan scripts flag collage", "planned_path": "public/textures/languages/collage-himalaya.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags from the Himalaya region woven into a globe with snow peaks, no text"},
  {"id": "collage-indigenous-americas", "surface": "Indigenous Americas flag collage", "planned_path": "public/textures/languages/collage-indigenous-americas.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of flags and woven patterns honouring Indigenous languages of the Americas, globe composition, no text"},
  {"id": "collage-world-languages", "surface": "World languages flag collage", "planned_path": "public/textures/languages/collage-world-languages.jpg", "fallback_base": "#0b1026", "fallback_accent": "#8ab4ff", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Collage of many country flags from every continent woven into one glowing globe, no text"},
  {"id": "languages-hero", "surface": "Languages header backdrop", "planned_path": "public/textures/languages/languages-hero.jpg", "fallback_base": "#0b1026", "fallback_accent": "#e8c15a", "fallback_pattern": "panels", "size": "1600x900", "prompt": "Dark globe wrapped in glowing ribbons of many world scripts, quiet behind white text, no readable text"},
  {"id": "language-detail", "surface": "Language detail panel backdrop", "planned_path": "public/textures/languages/language-detail.jpg", "fallback_base": "#10101a", "fallback_accent": "#a78bfa", "fallback_pattern": "stripes", "size": "1600x900", "prompt": "Dark atlas page with faint gold meridian lines and flag-colour threads, quiet behind text, seamless tile, no text"},
  {"id": "translation-path", "surface": "Translation path medallion", "planned_path": "public/textures/languages/translation-path.jpg", "fallback_base": "#0d1f1a", "fallback_accent": "#34d399", "fallback_pattern": "plain", "size": "512x512", "prompt": "Small round emerald medallion with two speech bubbles exchanging a gold omega spark, centred, no text"},
]);

export function languageWrap(id) {
  return LANGUAGE_WRAPS.find((w) => w.id === id) || null;
}

export function collageWrap(collageId) {
  return languageWrap(`collage-${collageId}`) || languageWrap('collage-world-languages');
}

export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') {
    return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  }
  if (wrap.fallback_pattern === 'stripes') {
    return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  }
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}

export function wrapBackground(id, veil = 'rgba(6,9,19,0.86)') {
  const w = languageWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(${veil}, ${veil}), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
