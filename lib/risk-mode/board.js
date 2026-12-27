// lib/risk-mode/board.js — divided-map boards for Risk Mode
// (Merlin, Dec 27 2026): ONLY the divided map view. A continent
// board is that continent divided into its countries; a country
// board is that one country divided into its provinces / states
// / regions. No province/state-deep worlds, nothing invented:
// outlines + flags are the Master World register's own. A
// country divided into more pieces than a Risk board holds
// (France 101, UK 232) merges NEAREST divisions into one
// territory — none dropped, the merge is named on the board.

export const MAX_TERRITORIES = 54;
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

export const scopeLabel = (scope) => (scope.kind === 'continent'
  ? `${scope.continent} divided into its countries`
  : `${scope.countryName} divided into its ${scope.divisionWord || 'regions'}`);
