// Guide index (Merlin, Dec 29 2026): the place/world realms the
// Hitchhiker's Guide covers, listed as destinations. Each entry
// links its EXISTING route (verified present at head d4f347d2 —
// every slug below has an app/<slug>/page.jsx; no dead links) and
// carries a world-seed preset: the same seed always grows the same
// seeded multiverse world named for that destination. This index
// only lists and links — it moves no portals and reorganises no
// placements; the Floor Directory stays exactly as Merlin set it.
// Source order preserved from the Remaining Floor Directory Links
// list (32 of the 35 remaining; the other 3 are not place/world
// realms and stay out of the Guide).

const RAW = [
  ['tir-na-nog', 'Tír na nÓg', 'Otherworld'],
  ['tlalocan', 'Tlalocan', 'Otherworld'],
  ['prince-edward-island', 'Prince Edward Island', 'Canada'],
  ['alberta', 'Alberta', 'Canada'],
  ['british-columbia', 'British Columbia', 'Canada'],
  ['british-columbia-true', 'British Columbia (True)', 'Canada'],
  ['manitoba', 'Manitoba', 'Canada'],
  ['new-brunswick', 'New Brunswick', 'Canada'],
  ['northwest-territories', 'Northwest Territories', 'Canada'],
  ['nova-scotia', 'Nova Scotia', 'Canada'],
  ['nunavut', 'Nunavut', 'Canada'],
  ['ontario', 'Ontario', 'Canada'],
  ['quebec', 'Québec', 'Canada'],
  ['saskatchewan', 'Saskatchewan', 'Canada'],
  ['yukon', 'Yukon', 'Canada'],
  ['aaru', 'Aaru', 'Otherworld'],
  ['newfoundland-labrador', 'Newfoundland and Labrador', 'Canada'],
  ['london', 'London', 'City'],
  ['moscow', 'Moscow', 'City'],
  ['new-york-city', 'New York City', 'City'],
  ['olympus-map-node', 'Olympus Map Node', 'Olympus'],
  ['paris', 'Paris', 'City'],
  ['tiangong', 'Tiangong', 'Otherworld'],
  ['elysium', 'Elysium', 'Otherworld'],
  ['mount-olympus', 'Mount Olympus', 'Olympus'],
  ['olympus', 'Olympus', 'Olympus'],
  ['orun', 'Orun', 'Otherworld'],
  ['svarga', 'Svarga', 'Otherworld'],
  ['takamagahara', 'Takamagahara', 'Otherworld'],
  ['valhalla', 'Valhalla', 'Otherworld'],
  ['vyraj', 'Vyraj', 'Otherworld'],
  ['rem', 'REM', 'Realm'],
];

/** Deterministic seed preset for a destination slug. */
export function destinationSeed(slug) {
  return `Guide-${slug}`;
}

export const GUIDE_DESTINATIONS = RAW.map(([slug, name, kind]) => ({
  slug,
  name,
  kind,
  route: `/${slug}`,
  seed: destinationSeed(slug),
}));

/** Case/diacritic-insensitive search over name, slug, and kind. */
export function searchDestinations(query, list = GUIDE_DESTINATIONS) {
  const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = fold(query).trim();
  if (!q) return list.slice();
  return list.filter((d) => fold(`${d.name} ${d.slug} ${d.kind}`).includes(q));
}
