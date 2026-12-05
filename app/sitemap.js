// app/sitemap.js — generated sitemap for olympusverse.com.
//
// Built from the real route list, so it can never drift from the site:
//   - the home page (the hub),
//   - every god-menu satellite EXCEPT the owner-only ones (agent-engine and
//     agent-forge are satellites but owner-gated, so they stay out),
//   - every public static route in lib/seo-routes.js ROUTE_SEO with
//     sitemap: true (the non-satellite pages: heavens, creator, store
//     family, trifold, and the rest).
// Dynamic routes (ids cannot be enumerated) and noindex routes are never
// listed. Key hub routes get higher priority; everything else is a standard
// program entry.

import { allGodMenuSatellites } from '@/lib/god-menus';
import { SEO_SITE, isOwnerOnly } from '@/lib/seo';
import { ROUTE_SEO } from '@/lib/seo-routes';

const BASE = SEO_SITE.url;

// Key landing pages worth crawling first (all are also program routes,
// listed here only for their priority/frequency bump).
const KEY_ROUTES = new Set(['store', 'hermes', 'babel', 'agora', 'mega-city']);

export default function sitemap() {
  const now = new Date();
  const entries = [
    {
      url: BASE,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
  ];
  const seen = new Set([BASE]);

  function push(path, priority, changeFrequency) {
    const url = `${BASE}${path}`;
    if (seen.has(url)) return;
    seen.add(url);
    entries.push({ url, lastModified: now, changeFrequency, priority });
  }

  for (const key of allGodMenuSatellites()) {
    if (isOwnerOnly(key)) continue;
    const keyRoute = KEY_ROUTES.has(key);
    push(`/${key}`, keyRoute ? 0.8 : 0.6, keyRoute ? 'weekly' : 'monthly');
  }

  for (const [route, entry] of Object.entries(ROUTE_SEO)) {
    if (!entry.sitemap) continue;
    if (isOwnerOnly(route)) continue;
    const keyRoute = KEY_ROUTES.has(route);
    push(`/${route}`, keyRoute ? 0.8 : 0.6, keyRoute ? 'weekly' : 'monthly');
  }

  return entries;
}
