// lib/menu-search.js
// Pure, unit-testable search over the 10 god menus.
//
// The UI (components/SatelliteMenu.jsx) calls filterMenuIndex(query, { t, satIndex })
// with the same `t` and `satIndex` it already uses for rendering, so search
// matches exactly what the user sees — translated satellite titles/subtitles
// plus the Babel tower floors (lib/babel/floors), which live one level deeper
// than the menu rows.
//
// Shape of a result entry:
//   { god, category, kind: 'satellite' | 'floor' | 'planet', key, name, sub, route, satKey, pos }
// The launch contract is (route, satKey, pos) — identical to the menu's
// onLaunch(route, key, sat.pos) path.
import { GOD_MENUS, AGENT_FORGE_MENU, AGENT_ENGINE_MENU } from './god-menus.js';
import { FLOORS } from './babel/floors.js';
import { PLANET_CHOOSERS } from './planets/planet-choosers.js';

/**
 * Flat search index: one satellite entry per satellite, plus one floor entry
 * per Babel floor. `t` is the menu's i18n lookup, `satIndex` the menu's
 * satellite Map (key -> { route, pos, ... }).
 */
export function buildMenuIndex({ t, satIndex }) {
  const entries = [];
  for (const menu of GOD_MENUS) {
    for (const key of menu.satellites) {
      const sat = satIndex.get(key);
      if (!sat) continue;
      // Menu-only entries have no locale strings: search results wear
      // the same shared display copy as the menu row, never an echoed key.
      const menuOnly = key === AGENT_FORGE_MENU.key ? AGENT_FORGE_MENU
        : key === AGENT_ENGINE_MENU.key ? AGENT_ENGINE_MENU : null;
      const title = menuOnly ? menuOnly.title : t(`sat.${key}.title`);
      const subtitle = menuOnly ? menuOnly.subtitle : t(`sat.${key}.subtitle`);
      entries.push({
        god: menu.god,
        category: menu.category,
        kind: 'satellite',
        key,
        name: title,
        sub: subtitle,
        route: sat.route,
        satKey: key,
        pos: sat.pos,
      });
      // Planet lists are the only other programs that live deeper
      // than a satellite row — mirror the Jupiter / Mars lists from
      // the menu's programsFor() (components/SatelliteMenu.jsx):
      // the in-hub dives (Jupiter 1, Mars 1) ride the parent's
      // planet: launch; the standalone routes are already
      // satellites of their own, so only the dives are added here.
      if (key === 'jupiter-2' || key === 'mars') {
        const chooser = key === 'jupiter-2' ? PLANET_CHOOSERS.jupiter : PLANET_CHOOSERS.mars;
        const planetKey = key === 'jupiter-2' ? 'jupiter' : 'mars';
        for (const opt of chooser.options) {
          if (opt.target.kind === 'route') continue;
          entries.push({
            god: menu.god,
            category: menu.category,
            kind: 'planet',
            key: opt.id,
            name: opt.label,
            sub: opt.description,
            route: `planet:${planetKey}`,
            satKey: key,
            pos: sat.pos,
          });
        }
      }
      // Babel's floors are the only programs that live deeper than a
      // satellite row — mirror the floor list from the menu's programsFor().
      if (key === 'babel') {
        for (const f of FLOORS) {
          entries.push({
            god: menu.god,
            category: menu.category,
            kind: 'floor',
            key: `babel-floor-${f.id}`,
            name: f.name,
            sub: f.subtitle,
            route: f.kind === 'route' ? f.route : `/babel?floor=${f.id}`,
            satKey: 'babel',
            pos: sat.pos,
          });
        }
        // Street level (Dec 12, 2026): mirror the satellite menu's
        // district row under the tower.
        entries.push({
          god: menu.god,
          category: menu.category,
          kind: 'floor',
          key: 'babel-district',
          name: 'The District',
          sub: 'Tower district — walk, drive, missions',
          route: '/babel/district',
          satKey: 'babel',
          pos: sat.pos,
        });
      }
    }
  }
  return entries;
}

/**
 * Case-insensitive includes-match over entry names + subtitles.
 * Returns groups in GOD_MENUS order:
 *   [{ god, category, results: [entry, ...] }, ...]
 * Empty/blank query -> [] (the UI renders the normal category view instead).
 */
export function filterMenuIndex(query, { t, satIndex }) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const groups = new Map();
  for (const e of buildMenuIndex({ t, satIndex })) {
    const hay = `${e.name || ''} ${e.sub || ''}`.toLowerCase();
    if (!hay.includes(q)) continue;
    if (!groups.has(e.god)) {
      groups.set(e.god, { god: e.god, category: e.category, results: [] });
    }
    groups.get(e.god).results.push(e);
  }
  const order = new Map(GOD_MENUS.map((m, i) => [m.god, i]));
  return [...groups.values()].sort((a, b) => order.get(a.god) - order.get(b.god));
}
