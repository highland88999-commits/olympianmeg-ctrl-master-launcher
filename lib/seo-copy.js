// lib/seo-copy.js — pure SEO copy helpers.
//
// Imports only the generated per-page description table (lib/seo-descriptions.js,
// also pure data) — no fs, no JSON, safe to import from node tests. lib/seo.js
// (the webpack side) wraps these with the real locale dictionary and the
// god-menu category. Tests import this file directly and pass en.json in.

import { SEO_DESCRIPTIONS } from './seo-descriptions.js';

export const SITE_URL = 'https://olympusverse.com';
export const SITE_NAME = 'NEXUS VORTEX';

// Display copy for satellite keys that have NO sat.<key>.title/subtitle in
// lib/i18n/locales/en.json. Every entry is grounded in the page itself
// (its heading or its own file comment) — never invented:
//   hockey: page title div "ICE HOCKEY 6v6" + "6v6 with goalies. Real NHL
//     rules: icing, delayed offside, 2:00 penalties, OT 3v3, shootout."
//   soccer: lib/sports/soccer.js FORMAT_SHORT = 'Olympus Cup · 2×10:00'.
//   tennis: page header "Olympus Tennis: singles vs AI."
//   table-tennis: page header "Olympus Table Tennis: fast singles vs AI."
//   volleyball: page header "Olympus Volleyball: 2v2 beach volleyball.
//     (21/21/15, win by 2)."
//   beer-pong: page header "Olympus Beer Pong ... 9-cup beer pong vs AI."
//   water-slide: page header "Olympus Water Slide: a winding slide ride."
//   rollercoaster: page header "Olympus Rollercoaster: a full 3D coaster ride."
//   merry-go-round: page header "Olympus Merry-Go-Round: a classic carousel
//     ride. Rotating platform, horses that gallop up and down on brass poles."
//   run-it-straight: page header "'Run It Straight': one-on-one collision sport."
//   starforge: page copy "Settle the island, build warp lanes and stations,
//     and reach the points target first — alone against three agents, or
//     around a table with friends."
//   attractions-complex: its ATTRACTIONS list names Rollercoaster,
//     Merry-Go-Round, Water Slide, Hall of Mirrors.
//   hall-of-mirrors: page header "Olympus Hall of Mirrors: a mirror maze.
//     Maze layout: 1 = mirror wall, 0 = path. 11x11."
//   agent-forge: lib/god-menus.js AGENT_FORGE_MENU (title + subtitle).
//     Owner-only — its metadata is suppressed anyway (see OWNER_ONLY in
//     lib/seo-routes.js); this keeps titleFor honest if ever read.
//   omega-mind: page copy "THOUGHT JOURNAL (this device only)" +
//     "Your thoughts stay in this browser — there is no account and no cloud."
//     (Disambiguates it from 'journal', which is the cloud journal.)
//   olympus-b2b: page content (content.js SERVICES: Custom Web Builds, 3D
//     Experiences, Automation, Commerce). (Disambiguates it from
//     'business-services', the grants/loans/mentors directory.)
export const SEO_COPY_OVERRIDES = {
  hockey: { title: 'Ice Hockey 6v6', subtitle: '6v6 with goalies, real NHL rules.' },
  soccer: { title: 'Soccer', subtitle: 'Olympus Cup · 2×10:00.' },
  tennis: { title: 'Tennis', subtitle: 'Singles vs AI.' },
  'table-tennis': { title: 'Table Tennis', subtitle: 'Fast singles vs AI.' },
  volleyball: { title: 'Volleyball', subtitle: '2v2 beach volleyball, win by 2.' },
  'beer-pong': { title: 'Beer Pong', subtitle: '9-cup beer pong vs AI.' },
  'water-slide': { title: 'Water Slide', subtitle: 'A winding slide ride.' },
  rollercoaster: { title: 'Rollercoaster', subtitle: 'A full 3D coaster ride.' },
  'merry-go-round': { title: 'Merry-Go-Round', subtitle: 'A classic carousel ride.' },
  'run-it-straight': { title: 'Run It Straight', subtitle: 'One-on-one collision sport.' },
  starforge: { title: 'Starforge', subtitle: 'Settle the island and reach the target first.' },
  'attractions-complex': { title: 'Attractions Complex', subtitle: 'Rollercoaster, merry-go-round, water slide, hall of mirrors.' },
  'hall-of-mirrors': { title: 'Hall of Mirrors', subtitle: 'A mirror maze, 11×11.' },
  'agent-forge': { title: 'Agent Forge', subtitle: 'Personal AI & Brain Sync' },
  'omega-mind': { title: 'Omega Mind', subtitle: 'Thought journal on this device only — no account, no cloud.' },
  'olympus-b2b': { title: 'Olympus B2B', subtitle: 'Custom web builds, 3D experiences, automation and commerce.' },
  // music: page H1 "Your music, on your phone." + sub "All your songs, in one place. Tap one to play."
  // (app/music/page.jsx, post-simplification). No sat.music.* in en.json, so the override carries it.
  music: { title: 'Music', subtitle: 'All your songs, in one place. Tap one to play.' },
};

export function titleFor(en, key) {
  const o = SEO_COPY_OVERRIDES[key];
  if (o) return o.title;
  return en[`sat.${key}.title`] || key;
}

export function subtitleFor(en, key) {
  const o = SEO_COPY_OVERRIDES[key];
  if (o) return o.subtitle;
  return en[`sat.${key}.subtitle`] || '';
}

// Per-page descriptions — written for each specific page, not a shared
// template. Priority: the hand-reviewed per-page table
// (lib/seo-descriptions.js, composed from each page's own words), then
// title + subtitle (both per-page copy), then the title alone. No count
// claim (the old "one of 135 pocket universes" was stale — the real count
// is 233) and no shared suffix, so no two pages share a description.
export function descriptionFor(en, key, category) {
  const perPage = SEO_DESCRIPTIONS[key];
  if (perPage) return perPage;
  const title = titleFor(en, key);
  const subtitle = subtitleFor(en, key);
  return subtitle ? `${title} — ${subtitle}` : title;
}

// Per-route OG image: the first path segment's image from the generated
// lib/seo-images.js map (real house imagery, verified at head), else the
// house default. Returns { url, width, height } — width/height only for
// the default, whose dimensions are verified (1200×600); per-route images
// omit dimensions so crawlers read them from the file itself.
export function imageFor(imagesMap, route) {
  const first = route.split('/')[0];
  const rel = imagesMap && imagesMap[first];
  if (rel) return { url: `${SITE_URL}${rel}` };
  return { url: `${SITE_URL}/og-image.png`, width: 1200, height: 600 };
}


// True keywords for a page, derived from its own display copy (title +
// subtitle) — the world's real name, what you do there, its real features.
// No invented claims, no stuffing: only words the page itself uses, lower
// cased, deduped, at most 10. Two-letter words with a letter in them are kept
// (3D, AI, 6v6); pure numbers and single letters are dropped.
const KEYWORD_STOPWORDS = new Set(
  'a an the and or of to in on for with your you it is are was were be been by at as from into over under after before between through during each every all any no not only own same so than too very can will just should now here there then once this that these those'.split(' '),
);

export function keywordsFor(...texts) {
  const seen = new Set();
  const out = [];
  for (const text of texts) {
    if (!text) continue;
    const clean = String(text)
      .replace(/&[a-z]+;/gi, ' ')
      .replace(/[^a-zA-Z0-9 -]/g, ' ');
    for (const raw of clean.split(/[\s-]+/)) {
      const w = raw.toLowerCase();
      if (w.length < 2 || !/[a-z]/.test(w)) continue;
      if (KEYWORD_STOPWORDS.has(w) || seen.has(w)) continue;
      seen.add(w);
      out.push(w);
      if (out.length >= 10) return out;
    }
  }
  return out;
}

// The full Next.js metadata object for one route. `robots` is optional:
// pass { index: false, follow: false } for owner-only / noindex routes.
export function buildMetadata({ title, description, url, image, robots, keywords }) {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const meta = {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_US',
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [image.url],
    },
  };
  if (keywords && keywords.length) meta.keywords = keywords;
  if (robots) meta.robots = robots;
  return meta;
}

// Light VideoGame JSON-LD — only for routes that are unambiguously games
// (see VIDEO_GAME_GENRES in lib/seo-routes.js). No ratings, prices, or
// features are claimed: name, url, and genre only.
export function videoGameJsonLd({ name, url, genre }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name,
    url,
    genre,
    applicationCategory: 'Game',
  };
}
