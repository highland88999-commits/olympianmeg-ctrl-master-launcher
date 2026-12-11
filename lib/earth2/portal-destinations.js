// lib/earth2/portal-destinations.js
// Portal destination programs for the Earth 2 portal picker
// (sweep F7, Dec 10, 2026).
//
// Plain JS (no JSX, no React) so node:test can import it directly.
// The picker used to hardcode 5 programs under a comment saying
// "the 195 registered programs", so the other ~190 were unreachable
// from it. The list now comes from the program registry
// (allGodMenuSatellites, 237 keys): the 5 hand-written entries stay
// first, word for word, then every other registered program in
// label order.
//
// Titles/subtitles come from the locale strings the menu already
// uses (sat.<key>.title / sat.<key>.subtitle). A key with no locale
// string falls back to a prettified key for the label and the owning
// god menu's tagline for the description, so no row is ever blank
// or an echoed key.
//
// One exception: 'crocodile-swamp' is a curated entry with no god
// menu (a parked program, like the Rider) — it stays in the list
// because the portal to it already works. That makes the picker
// list 238 rows: 237 registered + crocodile-swamp.

import { allGodMenuSatellites, godMenuFor } from '../god-menus.js';

// The 5 curated entries the picker shipped with — kept first, word
// for word, so existing portals keep their copy.
export const CURATED_PROGRAM_DESTINATIONS = [
  { id: 'sports-complex', label: "Omega Olympia's", desc: '12 sports ringed in lava — walk the stone path and play.' },
  { id: 'hawkins', label: 'Hawkins', desc: 'The Stranger Things world — hunt Demogorgons, face Vecna.' },
  { id: 'crocodile-swamp', label: 'Crocodile Swamp', desc: 'The swamp run — fast water, faster jaws.' },
  { id: 'monopoly', label: 'Monopoly', desc: 'Full Hasbro rules — vs AI, pass-and-play, or online.' },
  { id: 'dream-engine', label: 'Dream Engine', desc: 'Build and explore dream worlds.' },
];

function prettifyKey(key) {
  return String(key).split('-').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}

// Full program list for the picker: curated first, then every other
// registered program. `t` is the i18n translator
// (sat.<key>.title / sat.<key>.subtitle); it returns the key itself
// when a string is missing, which is the fallback trigger below.
export function portalProgramDestinations(t) {
  const translate = typeof t === 'function' ? t : (key) => key;
  const curatedIds = new Set(CURATED_PROGRAM_DESTINATIONS.map((d) => d.id));
  const seen = new Set(curatedIds);
  const rest = [];
  for (const key of allGodMenuSatellites()) {
    if (seen.has(key)) continue;
    seen.add(key);
    const title = translate(`sat.${key}.title`);
    const subtitle = translate(`sat.${key}.subtitle`);
    const menu = godMenuFor(key);
    rest.push({
      id: key,
      label: title === `sat.${key}.title` ? prettifyKey(key) : title,
      desc: subtitle === `sat.${key}.subtitle`
        ? (menu ? menu.tagline : '')
        : subtitle,
    });
  }
  rest.sort((a, b) => a.label.localeCompare(b.label));
  return [...CURATED_PROGRAM_DESTINATIONS, ...rest];
}
