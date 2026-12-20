// lib/referral-system/wraps.js
// Wrap registry for the plain-English invite page (magenta = wrap me).
// Every surface renders its fallback colour today; returned art from the
// referral-system-graphics package swaps in per surface, no layout change.
export const REFERRAL_WRAPS = Object.freeze([
  { id: 'hero-plate', surface: 'Invite friends hero plate behind title', planned_path: 'public/textures/referral-system/hero-plate.jpg', fallback_base: '#071224', fallback_accent: '#ffd97a', fallback_pattern: 'panels', size: '1600x900', prompt: 'Warm Olympus doorway of light at dusk, golden threads leading from one open door to many friendly doors, hopeful, calm opaque centre for a title, no text' },
  { id: 'letter-wrap', surface: 'Invite Friends title letter wrap', planned_path: 'public/textures/referral-system/letter-wrap.jpg', fallback_base: '#0a1626', fallback_accent: '#ffd97a', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing gold and soft blue light threads on deep navy, bright even fill for title letters, seamless tile, no text' },
  { id: 'steps-plate', surface: 'How it works three steps plate', planned_path: 'public/textures/referral-system/steps-plate.jpg', fallback_base: '#081426', fallback_accent: '#7dd3fc', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Three glowing stepping stones of light crossing calm dark water toward a golden shore, quiet opaque centre, no text' },
  { id: 'your-link-plate', surface: 'Your link join and share plate', planned_path: 'public/textures/referral-system/your-link-plate.jpg', fallback_base: '#0d1226', fallback_accent: '#3a86ff', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Dark navy panel, one bright blue chain link of light joining two glowing orbs, subtle, seamless tile, no text' },
  { id: 'numbers-plate', surface: 'Your numbers stats plate', planned_path: 'public/textures/referral-system/numbers-plate.jpg', fallback_base: '#071a12', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Very dark emerald obsidian panel with faint gold veins, quiet enough behind large white numbers, seamless tile, no text' },
  { id: 'earn-plate', surface: 'What you earn plate', planned_path: 'public/textures/referral-system/earn-plate.jpg', fallback_base: '#141006', fallback_accent: '#fbbf24', fallback_pattern: 'panels', size: '1200x1200', prompt: 'A small golden coin of light splitting into ten soft rays on dark warm stone, one ray brighter, simple and calm, no text' },
  { id: 'paid-plate', surface: 'Getting paid plate', planned_path: 'public/textures/referral-system/paid-plate.jpg', fallback_base: '#071a12', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Small round emerald bank temple emblem with a gold glow on dark metal, centred, bold simple composition, no text' },
  { id: 'levels-plate', surface: 'No levels everyone same rate plate', planned_path: 'public/textures/referral-system/levels-plate.jpg', fallback_base: '#101426', fallback_accent: '#a78bfa', fallback_pattern: 'plain', size: '1024x1024', prompt: 'A row of equal glowing orbs all the same size and brightness on deep navy, fairness and calm, centred, no text' },
  { id: 'business-plate', surface: 'Want this for your business estimator plate', planned_path: 'public/textures/referral-system/business-plate.jpg', fallback_base: '#0a1420', fallback_accent: '#7dd3fc', fallback_pattern: 'panels', size: '1200x1200', prompt: 'A friendly small shopfront of light on a dark Olympus street at night, warm windows, quiet opaque centre, no text' },
  { id: 'ask-plate', surface: 'Ask us to build it form plate', planned_path: 'public/textures/referral-system/ask-plate.jpg', fallback_base: '#120f1e', fallback_accent: '#f0abfc', fallback_pattern: 'panels', size: '1200x1200', prompt: 'An open letter of soft light on a dark wooden desk beside a glowing pen, warm and welcoming, quiet centre, no text' },
]);

export function referralWrap(id) {
  return REFERRAL_WRAPS.find((w) => w.id === id) || null;
}

/** Opaque plate background: returned art over its fallback colour. */
export function wrapPlate(id) {
  const w = referralWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(5,10,20,0.88), rgba(5,10,20,0.88)), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
