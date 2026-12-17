// lib/calendar/backgrounds.js — calendar background wrap registry.
// Each choice paints a procedural CSS gradient NOW (never bare, never
// magenta — magenta means "wrap me") and layers the delivered graphic
// over it when the file lands at `path` (package:
// ~/workspace/your_files/calendar-graphics/). If the image 404s, the
// gradient simply stays — honest fallback, no broken-image icon.

const T = '/textures/calendar/';

function wrap(id, label, file, gradient, fallback) {
  return {
    id,
    label,
    path: `${T}${file}`,
    file,
    gradient,
    fallback,
    group: 'Calendar Backgrounds',
    type: 'background wrap',
    status: 'missing',
  };
}

export const CALENDAR_BACKGROUNDS = [
  wrap('midnight-observatory', 'Midnight Observatory', 'calendar-bg-midnight-observatory.jpg',
    'linear-gradient(160deg,#0b1526 0%,#16294a 45%,#0b1526 100%),radial-gradient(ellipse at 50% 0%,rgba(129,140,248,.22),transparent 55%)', '#101d38'),
  wrap('aurora-north', 'Aurora North', 'calendar-bg-aurora-north.jpg',
    'linear-gradient(170deg,#04121a 0%,#07303a 55%,#0a1a2e 100%),radial-gradient(ellipse at 30% 0%,rgba(52,211,153,.28),transparent 60%)', '#07222e'),
  wrap('prairie-dawn', 'Prairie Dawn', 'calendar-bg-prairie-dawn.jpg',
    'linear-gradient(180deg,#1a2340 0%,#4a2f4a 55%,#8a4a3a 100%),radial-gradient(ellipse at 50% 100%,rgba(251,191,36,.30),transparent 60%)', '#3a2a44'),
  wrap('deep-sea', 'Deep Sea', 'calendar-bg-deep-sea.jpg',
    'linear-gradient(180deg,#02141f 0%,#04304a 60%,#02141f 100%),radial-gradient(ellipse at 70% 20%,rgba(56,189,248,.20),transparent 55%)', '#04283c'),
  wrap('ember-forge', 'Ember Forge', 'calendar-bg-ember-forge.jpg',
    'linear-gradient(160deg,#180c08 0%,#3a160c 55%,#180c08 100%),radial-gradient(ellipse at 50% 100%,rgba(249,115,22,.28),transparent 60%)', '#2c130c'),
  wrap('violet-nebula', 'Violet Nebula', 'calendar-bg-violet-nebula.jpg',
    'linear-gradient(160deg,#120826 0%,#2a1450 55%,#120826 100%),radial-gradient(ellipse at 80% 10%,rgba(167,139,250,.30),transparent 55%)', '#1e0f3e'),
  wrap('pine-forest', 'Pine Forest', 'calendar-bg-pine-forest.jpg',
    'linear-gradient(180deg,#06140c 0%,#0c2e1c 60%,#06140c 100%),radial-gradient(ellipse at 50% 0%,rgba(74,222,128,.16),transparent 55%)', '#0a2416'),
  wrap('desert-dusk', 'Desert Dusk', 'calendar-bg-desert-dusk.jpg',
    'linear-gradient(180deg,#241430 0%,#5a2c34 55%,#9a5a34 100%),radial-gradient(ellipse at 50% 90%,rgba(253,186,116,.26),transparent 60%)', '#44263a'),
  wrap('glacier-light', 'Glacier Light', 'calendar-bg-glacier-light.jpg',
    'linear-gradient(170deg,#0a1c2e 0%,#16405e 55%,#0a1c2e 100%),radial-gradient(ellipse at 20% 0%,rgba(186,230,253,.26),transparent 55%)', '#12334e'),
  wrap('harvest-fields', 'Harvest Fields', 'calendar-bg-harvest-fields.jpg',
    'linear-gradient(180deg,#1c1a0c 0%,#3e3410 55%,#1c1a0c 100%),radial-gradient(ellipse at 50% 100%,rgba(250,204,21,.22),transparent 60%)', '#2e2810'),
  wrap('storm-coast', 'Storm Coast', 'calendar-bg-storm-coast.jpg',
    'linear-gradient(165deg,#0c1420 0%,#24344a 55%,#0c1420 100%),radial-gradient(ellipse at 60% 0%,rgba(148,163,184,.24),transparent 55%)', '#18263a'),
  wrap('star-chart', 'Star Chart', 'calendar-bg-star-chart.jpg',
    'linear-gradient(160deg,#080c1c 0%,#141c3c 55%,#080c1c 100%),radial-gradient(ellipse at 50% 30%,rgba(251,191,36,.14),transparent 50%)', '#101632'),
];

export function backgroundById(id) {
  return CALENDAR_BACKGROUNDS.find((b) => b.id === id) || null;
}
