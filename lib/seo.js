// lib/seo.js — SEO helpers for the NEXUS VORTEX launcher.
//
// programMetadata(key) builds per-route metadata for any god-menu satellite
// route from the canonical sources:
//   - display title / subtitle: lib/i18n/locales/en.json  (sat.<key>.title …)
//     with grounded overrides in lib/seo-copy.js for keys the locale file
//     does not carry (hockey, soccer, …) and for alias disambiguation
//     (omega-mind vs journal, olympus-b2b vs business-services).
//   - god category:             lib/god-menus.js          (godMenuFor)
//   - OG image:                 lib/seo-images.js         (real house art)
// routeMetadata(route, params) is the one entry point for every route:
// satellites go through programMetadata; every other route goes through the
// table in lib/seo-routes.js. Owner-only routes get NO public description —
// just robots noindex (plus robots.txt Disallow in app/robots.js).
// Plain JS, no dependencies, no JSX — safe to import from sitemap.js,
// robots-adjacent routes, and any server component's generateMetadata.
//
// NOTE on titles: the root layout defines title.template = '%s | NEXUS VORTEX',
// so `title` below is the bare program title and the template composes the
// full <title>. openGraph.title / twitter.title do NOT go through the
// template, so they carry the composed string explicitly.

import { godMenuFor } from './god-menus.js';
import en from './i18n/locales/en.json';
import {
  SITE_URL,
  SITE_NAME,
  titleFor,
  subtitleFor,
  descriptionFor,
  imageFor,
  keywordsFor,
  buildMetadata,
  videoGameJsonLd,
} from './seo-copy.js';
import { SEO_IMAGES } from './seo-images.js';
import {
  OWNER_ONLY,
  NOINDEX_ROUTES,
  ROUTE_SEO,
  VIDEO_GAME_GENRES,
} from './seo-routes.js';

/**
 * Per-program metadata for a program route (e.g. app/chess/page.jsx).
 * Usage in a SERVER component:
 *   import { programMetadata } from '@/lib/seo';
 *   export async function generateMetadata() { return programMetadata('chess'); }
 */
export function programMetadata(key) {
  const title = titleFor(en, key);
  const subtitle = subtitleFor(en, key);
  const description = descriptionFor(en, key, godMenuFor(key)?.category || '');
  const url = `${SITE_URL}/${key}`;
  return buildMetadata({
    title,
    description,
    url,
    image: imageFor(SEO_IMAGES, key),
    keywords: keywordsFor(title, subtitle),
  });
}

// Minimal metadata for owner-only routes: no title, no description, no OG —
// the page must not be described publicly. Robots noindex is the enforcement.
const NOINDEX_ONLY = { robots: { index: false, follow: false } };

export function isOwnerOnly(route) {
  return OWNER_ONLY.includes(route);
}

/**
 * The one entry point for every route. `route` is the path without a leading
 * slash ('' for home, 'enyo', 'agora/post/[id]'). `params` carries the real
 * dynamic segment values ({ id, username, userId }) so the canonical URL is
 * concrete. Returns a Next.js metadata object.
 */
export function routeMetadata(route, params) {
  if (!route) {
    // Home: the root layout owns the home metadata; this is only a fallback.
    // Same hub + Concourse copy as the root layout.
    return buildMetadata({
      title: SITE_NAME,
      description: 'The hub is the central space you arrive in. Tap the Concourse Orb to open the portal menu and step through to over 200 worlds, games, shops, and tools.',
      url: SITE_URL,
      image: imageFor(SEO_IMAGES, ''),
      keywords: keywordsFor('hub concourse orb portal menu worlds games shops tools nexus vortex olympus'),
    });
  }
  if (isOwnerOnly(route)) return NOINDEX_ONLY;
  const entry = ROUTE_SEO[route];
  if (entry) {
    let url = `${SITE_URL}/${route}`;
    if (entry.dynamic && params && params[entry.dynamic]) {
      url = `${SITE_URL}/${route.replace(`[${entry.dynamic}]`, String(params[entry.dynamic]))}`;
    }
    const meta = buildMetadata({
      title: entry.title,
      description: entry.description,
      url,
      image: imageFor(SEO_IMAGES, route),
      keywords: keywordsFor(entry.title, entry.description),
    });
    if (entry.noindex || NOINDEX_ROUTES.includes(route)) {
      meta.robots = { index: false, follow: false };
    }
    return meta;
  }
  // God-menu satellite (or an unknown route — falls back to the raw key).
  return programMetadata(route);
}

// VideoGame JSON-LD for a route, or null. Only routes in VIDEO_GAME_GENRES
// (unambiguous games) get one — worlds, tools, shops, and social pages do not.
export function routeJsonLd(route) {
  const genre = VIDEO_GAME_GENRES[route];
  if (!genre) return null;
  const title = titleFor(en, route);
  return videoGameJsonLd({
    name: title,
    url: `${SITE_URL}/${route}`,
    genre,
  });
}

/** Site-wide constants, shared by layout / sitemap / robots. */
export const SEO_SITE = {
  url: SITE_URL,
  name: SITE_NAME,
  locale: 'en_US',
};
