// lib/holoframe/elevator.js — the new elevator system inside
// Holoframe (Merlin Dec 25 2026): god planets in a vertical
// carousel, one centred, god name below, 9 sun graphics
// dissolving behind with the god accent tint. Clicking the
// centred planet opens that planet's portals; every program
// in the new floor-directory system is reachable from here.
// Data comes from the same realm-floor register the tower
// uses, so Holoframe can never drift from the directory.
import { groupedRealmFloors } from '../skyscraper/realm-floors.js';

// Merlin's own extra portal on the Ares planet. It is only
// ever added when the server has verified his Supabase
// session (app/api/holoframe/ares-portal) — never from a
// client-side email check alone.
export const ARES_OWNER_PORTAL = Object.freeze({
  slug: 'ares-owner',
  route: '/ares',
  name: 'ARES Console',
  title: 'ARES Console — Merlin only',
  description: 'Your private ARES door, on your account only.',
  floor: null,
  ownerOnly: true,
});

export const ELEVATOR_GODS = groupedRealmFloors().map((g) => ({
  god: g.god,
  accent: g.accent,
  domain: g.domain,
  // The planet exactly as it wears in /hub.
  planet: `/textures/god-planets/god-planet-${g.god.toLowerCase()}.jpg`,
  sun: g.floors[0] && g.floors[0].sun ? g.floors[0].sun : null,
  portals: g.floors.map((f) => ({
    slug: f.slug, route: f.route, name: f.name,
    title: f.title, description: f.description, floor: f.floor,
  })),
}));

export const ELEVATOR_PORTAL_COUNT =
  ELEVATOR_GODS.reduce((n, g) => n + g.portals.length, 0);

// Portals standing on one god planet. The Ares owner portal
// appears only for a server-verified owner session.
export function portalsForGod(god, { owner = false } = {}) {
  const entry = ELEVATOR_GODS.find((g) => g.god === god);
  if (!entry) return [];
  if (god === 'Ares' && owner) return [ARES_OWNER_PORTAL, ...entry.portals];
  return entry.portals;
}

// Search every portal in the new system by name, title,
// description, route or god.
export function searchElevator(query, { owner = false } = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const out = [];
  for (const g of ELEVATOR_GODS) {
    for (const p of portalsForGod(g.god, { owner })) {
      const hay = `${p.name} ${p.title} ${p.description} ${p.route} ${g.god}`.toLowerCase();
      if (hay.includes(q)) out.push({ ...p, god: g.god, accent: g.accent });
    }
  }
  return out;
}
