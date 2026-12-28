// lib/risk-mode/board.js — divided-map boards for Risk Mode
// (Merlin, Dec 27 2026): ONLY the divided map view. A continent
// board is that continent divided into its countries; a country
// board is that one country divided into its provinces / states
// / regions. No province/state-deep worlds, nothing invented:
// outlines + flags are the Master World register's own. A
// country divided into more pieces than a Risk board holds
// (France 101, UK 232) merges NEAREST divisions into one
// territory — none dropped, the merge is named on the board.
//
// Two modes (Merlin, Dec 27 2026 23:19): DIVIDED is how it
// was — one continent or one country, divided. INTERNATIONAL
// is the rest of the world: every mapped country divvied
// smartly into one world board, grouped by continent so the
// official continent bonuses pay, nearest countries merged
// into a territory, none dropped, members named.

export const MAX_TERRITORIES = 54;
export const INTERNATIONAL_TERRITORIES = 60;
export const BOARD_CONTINENTS = Object.freeze([
  'North America', 'South America', 'Europe', 'Africa', 'Asia', 'Oceania',
]);

const centre = (list) => ({
  lat: list.reduce((s, t) => s + t.lat, 0) / list.length,
  lon: list.reduce((s, t) => s + t.lon, 0) / list.length,
});

// Greedy nearest-neighbour merge until the board fits. Fully
// deterministic (same input -> same territories on every
// client, which PvP state sync relies on).
export function clusterTerritories(list, max = MAX_TERRITORIES) {
  const work = list.map((t) => ({ ...t, members: [t.name] }));
  const d2 = (a, b) => {
    let dLon = Math.abs(a.lon - b.lon); if (dLon > 180) dLon = 360 - dLon;
    return (a.lat - b.lat) ** 2 + dLon ** 2;
  };
  while (work.length > max) {
    let bi = 0; let bj = 1; let bd = Infinity;
    for (let i = 0; i < work.length; i++) {
      for (let j = i + 1; j < work.length; j++) {
        const d = d2(work[i], work[j]);
        if (d < bd) { bd = d; bi = i; bj = j; }
      }
    }
    const a = work[bi]; const b = work[bj];
    const members = [...a.members, ...b.members];
    const c = centre([a, b]);
    work.splice(bj, 1);
    work[bi] = {
      ...a, lat: c.lat, lon: c.lon, members,
      name: `${a.name} +${members.length - 1}`,
      outlines: [...(a.outlines || []), ...(b.outlines || [])],
    };
  }
  return work;
}

// Quadrant bonus groups for a divided country (derived,
// flagged in the round STATE): holding a whole quadrant pays
// like holding a continent.
function quadrantGroups(list, countryName) {
  const lats = [...list].sort((a, b) => a.lat - b.lat);
  const lons = [...list].sort((a, b) => a.lon - b.lon);
  const midLat = lats[Math.floor(lats.length / 2)].lat;
  const midLon = lons[Math.floor(lons.length / 2)].lon;
  return list.map((t) => ({
    ...t,
    group: `${t.lat >= midLat ? 'North' : 'South'}${t.lon >= midLon ? 'east' : 'west'} ${countryName}`,
  }));
}

export function continentTerritories(countries, continent) {
  return countries
    .filter((c) => c.continent === continent && c.outlines?.length)
    .map((c) => ({
      id: c.iso2 || c.slug, name: c.name, group: c.subregion || continent,
      lat: c.lat, lon: c.lon, outlines: c.outlines,
      flag: c.flag || null, accent: c.accent || null,
    }));
}

export function countryTerritories(country) {
  const divisions = (country.admin1 || [])
    .filter((a) => a.outlines?.length)
    .map((a) => ({
      id: `${country.iso2 || country.slug}-${a.slug}`,
      name: a.name, lat: a.lat, lon: a.lon, outlines: a.outlines,
      flag: a.flag || country.flag || null,
      accent: country.accent || null,
    }));
  const clustered = clusterTerritories(divisions);
  return {
    territories: quadrantGroups(clustered, country.name),
    divisionCount: divisions.length,
    merged: divisions.length - clustered.length,
  };
}

// Smart divvy: territories per continent follow the square
// root of its mapped-country count (big continents get more
// board, small island continents are not swamped), largest
// remainder, minimum 4, never more than its countries.
// Deterministic: same mapping data -> same board everywhere.
export function internationalAllocation(countries, total = INTERNATIONAL_TERRITORIES) {
  const counts = BOARD_CONTINENTS.map((continent) => ({
    continent,
    count: countries.filter((c) => c.continent === continent && c.outlines?.length).length,
  })).filter((x) => x.count > 0);
  const target = Math.min(total, counts.reduce((n, x) => n + x.count, 0));
  const weight = counts.reduce((n, x) => n + Math.sqrt(x.count), 0);
  const rows = counts.map((x) => {
    const exact = target * Math.sqrt(x.count) / weight;
    return { ...x, seats: Math.min(x.count, Math.max(4, Math.floor(exact))), frac: exact % 1 };
  });
  let sum = rows.reduce((n, x) => n + x.seats, 0);
  const byFrac = [...rows].sort((a, b) => b.frac - a.frac);
  let i = 0;
  while (sum < target && byFrac.some((x) => x.seats < x.count)) {
    const row = byFrac[i % byFrac.length]; i += 1;
    if (row.seats < row.count) { row.seats += 1; sum += 1; }
  }
  while (sum > target && rows.some((x) => x.seats > 4)) {
    const row = [...rows].filter((x) => x.seats > 4)
      .sort((a, b) => a.frac - b.frac)[0];
    row.seats -= 1; sum -= 1;
  }
  return Object.fromEntries(rows.map((x) => [x.continent, x.seats]));
}

export function internationalTerritories(countries) {
  const allocation = internationalAllocation(countries);
  const territories = [];
  let countryCount = 0;
  for (const continent of BOARD_CONTINENTS) {
    const list = continentTerritories(countries, continent);
    if (!list.length) continue;
    countryCount += list.length;
    const clustered = clusterTerritories(list, allocation[continent] || list.length);
    for (const t of clustered) {
      territories.push({
        ...t,
        id: `world-${t.id}`,
        group: continent,
        continent,
        members: t.members || [t.name],
      });
    }
  }
  return { territories, countryCount, allocation };
}

// Country selection: the territory a picked home country
// sits in, even when it merged with its nearest neighbours.
export function territoryForCountry(territories, countryName) {
  if (!countryName) return '';
  const hit = territories.find((t) => t.name === countryName
    || (t.members || []).includes(countryName));
  return hit ? hit.id : '';
}

export const scopeLabel = (scope) => (scope.kind === 'international'
  ? 'International — the whole world, divvied by continent'
  : scope.kind === 'continent'
  ? `${scope.continent} divided into its countries`
  : `${scope.countryName} divided into its ${scope.divisionWord || 'regions'}`);

// Camera distance that frames a board of width x height
// (board units) on a screen of the given aspect, fov 46
// vertical. Legibility first (Merlin, Dec 28 2026): frame by
// aspect, but never pull so far back that territory labels
// go unreadable on a phone — pan/zoom/tap-focus cover the
// rest, FIT MAP returns here.
export function fitDistance(width, height, aspect) {
  const tanV = Math.tan((46 * Math.PI) / 360);
  const distH = ((height / 2 + 5) / tanV) * 1.12;
  const distW = ((width / 2 + 5) / (tanV * Math.max(0.3, aspect))) * 1.12;
  const fullFit = Math.max(distH, distW);
  return Math.max(34, Math.min(150, Math.min(fullFit, distH * 1.3)));
}
