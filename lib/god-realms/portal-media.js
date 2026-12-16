// lib/god-realms/portal-media.js — god-realm portal video + border
// shared pattern (Merlin, Dec 15 2026): "the portals in apollo
// should share the same video as they do in concourse... the portal
// borders need a shared wrap that matches the planet exterior with
// the same glow".
//
// VIDEO: the doorway face wears the program's own concourse portal
// video (/videos/portals/<key>.mp4, lib/portal-videos.js) — the
// same file, no new bytes. Bandwidth discipline matches concourse:
// faces load SEQUENTIALLY (one at a time, metadata first frame),
// and only the nearest few doorways actually play; the rest rest
// paused on their first frame, exactly like concourse faces.
// Portal videos run 10-14 MB each, so 15 autoplaying doorways
// would be a bandwidth bill, not a feature.
//
// BORDER: the frame wears the god planet's exterior wrap — the
// same procedural wrap the hub planet wears (lib/hub-planet-wraps
// godPlanetWrap, generated from the god's band colour) — with the
// house glow ramp: floor far away, max up close, light animates.
// One spec per god derived from GOD_BANDS, so every god realm
// rolls out the same pattern by naming its god.
//
// Pure module: no JSX, no THREE, no DOM at import time.

import { GOD_BANDS } from '../god-orbits.js';
import { GOD_MENUS } from '../god-menus.js';
import { portalHasVideo } from '../portal-videos.js';
import { godGlowForDistance, GLOW_MAX, GLOW_MIN } from './glow.js';

/** Doorway face aspect (PORTAL_WIDTH 3 m x PORTAL_HEIGHT 4 m). */
export const DOORWAY_ASPECT = 3 / 4;

/** How many doorways play video at once (the nearest ones). */
export const PORTAL_VIDEO_PLAYING_MAX = 3;

/** Beyond this range (m) a doorway never plays, only rests. */
export const PORTAL_VIDEO_PLAY_RANGE = 55;

/** Sequential face load step timeout (concourse value). */
export const PORTAL_VIDEO_LOAD_STEP_MS = 5000;

/** The concourse portal video URL for a program key, or null. */
export function portalVideoUrlFor(key) {
  if (typeof key !== 'string' || !key) return null;
  return portalHasVideo(key) ? `/videos/portals/${key}.mp4` : null;
}

/**
 * Cover-fit UV transform for wearing a video on the portrait
 * doorway plane without stretching: crop the wider axis centred,
 * the same cover semantics concourse cards use. Returns
 * { repeat: [x, y], offset: [x, y] } or null when aspects match
 * or dimensions are not a video.
 */
export function doorwayCoverFit(videoWidth, videoHeight, doorwayAspect = DOORWAY_ASPECT) {
  if (!(videoWidth > 0) || !(videoHeight > 0) || !(doorwayAspect > 0)) return null;
  const videoAspect = videoWidth / videoHeight;
  if (Math.abs(videoAspect - doorwayAspect) < 1e-6) return null;
  if (videoAspect > doorwayAspect) {
    const shown = doorwayAspect / videoAspect;
    return { repeat: [shown, 1], offset: [(1 - shown) / 2, 0] };
  }
  const shown = videoAspect / doorwayAspect;
  return { repeat: [1, shown], offset: [0, (1 - shown) / 2] };
}

/**
 * Which doorways play: the nearest PORTAL_VIDEO_PLAYING_MAX within
 * PORTAL_VIDEO_PLAY_RANGE of the walker. Input: [{ key, x, z }];
 * walker { x, z }. Returns a Set of keys. Deterministic tie-break
 * by key so the playing set never flickers between equals.
 */
export function playingPortalKeys(portals, walker, max = PORTAL_VIDEO_PLAYING_MAX, range = PORTAL_VIDEO_PLAY_RANGE) {
  const scored = (portals || [])
    .map((p) => ({ key: p.key, d: Math.hypot(p.x - walker.x, p.z - walker.z) }))
    .filter((p) => p.d <= range)
    .sort((a, b) => a.d - b.d || String(a.key).localeCompare(String(b.key)));
  return new Set(scored.slice(0, Math.max(0, max)).map((p) => p.key));
}

/**
 * Border glow ramp (house glow law, Dec 8): floor GLOW_MIN up
 * close, max GLOW_MAX moving AWAY, one shared brightness —
 * delegated to lib/god-realms/glow.js / lib/glow-distance.js.
 * (Dec 16 fix: this ramp previously ran max-near/floor-far,
 * backwards against the law.) Nothing fully dark, ever.
 */
export const BORDER_GLOW_FLOOR = GLOW_MIN;
export const BORDER_GLOW_MAX = GLOW_MAX;
export function borderGlowForDistance(distance) {
  return godGlowForDistance(distance);
}

/**
 * Shared border spec for a god: the planet exterior wrap identity
 * (god + band colour + band index — godPlanetWrap's exact inputs,
 * so border and hub planet wear the identical generated wrap)
 * plus glow colour. Null for an unknown god.
 */
export function portalBorderSpecForGod(god) {
  const index = GOD_BANDS.findIndex((b) => b.god === god);
  if (index < 0) return null;
  const band = GOD_BANDS[index];
  return { god: band.god, color: band.color, index };
}

/** Realm route for a god planet (Apollo keeps its historic route). */
export function godRealmRoute(god) {
  if (!GOD_MENUS.some((m) => m.god === god)) return null;
  return god === 'APOLLO' ? '/apollo-realm' : `/god-realm/${String(god).toLowerCase()}`;
}

/** God name from a /god-realm/<slug> slug, or null. */
export function godFromRealmSlug(slug) {
  const menu = GOD_MENUS.find((m) => m.god.toLowerCase() === String(slug || '').toLowerCase());
  return menu ? menu.god : null;
}

export function prettifyProgramKey(key) {
  return String(key || '').split('-').filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

/**
 * The sports that live INSIDE the Sports Complex (Omega Olympia's,
 * app/sports-complex SPORTS ring — keep in step). Merlin, Dec 16
 * 2026: "all sports live inside sports complex, Ares god planet
 * needs only entrance to sports complex, not all sports
 * scattered." So on the ARES planet these never get their own
 * doorway — the one Sports Complex entrance leads to all of them.
 * The concourse menu registry (GOD_MENUS) is untouched: programs
 * keep their menu homes, only the planet consolidates.
 */
export const SPORTS_COMPLEX_SPORT_KEYS = Object.freeze([
  'volleyball', 'hockey', 'soccer', 'tennis', 'table-tennis',
  'run-it-straight', 'dodgeball', 'beer-pong', 'basketball',
  'air-hockey', 'luge', 'quidditch',
]);

/**
 * A god planet's portal set = its concourse menu destinations
 * (Merlin, Dec 15 2026: portals incorporated based on concourse
 * menu, same click-to-enter for ALL god planets). Titles may be
 * overridden per god (Apollo's display names); route is /<key>.
 * ARES exception (Dec 16): scattered sport doorways consolidate
 * into the single Sports Complex entrance.
 */
export function godRealmPortals(god, titles = {}) {
  const menu = GOD_MENUS.find((m) => m.god === god);
  if (!menu) return [];
  const keys = god === 'ARES'
    ? menu.satellites.filter((key) => !SPORTS_COMPLEX_SPORT_KEYS.includes(key))
    : menu.satellites;
  return keys.map((key) => ({
    key,
    title: titles[key]
      || (god === 'ARES' && key === 'sports-complex'
        ? 'Sports Complex — All Sports'
        : prettifyProgramKey(key)),
    route: `/${key}`,
  }));
}

/** Ring radius so doorways keep readable spacing at any count. */
export function godRealmRingRadius(count) {
  return Math.max(30, Math.ceil((Math.max(1, count) * 9) / (2 * Math.PI)));
}

/** Standing positions on the ring, facing centre (Apollo layout). */
export function godRealmPortalLayout(god, titles = {}) {
  const portals = godRealmPortals(god, titles);
  const radius = godRealmRingRadius(portals.length);
  return portals.map((portal, i) => {
    const theta = -Math.PI / 2 + (i * 2 * Math.PI) / portals.length;
    return {
      ...portal,
      x: radius * Math.cos(theta),
      z: radius * Math.sin(theta),
      normal: { x: -Math.cos(theta), z: -Math.sin(theta) },
      ry: Math.atan2(-Math.cos(theta), -Math.sin(theta)),
    };
  });
}
