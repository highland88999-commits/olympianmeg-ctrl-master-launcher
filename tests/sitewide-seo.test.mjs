// tests/sitewide-seo.test.mjs — site-wide SEO round (Dec 4, 2026).
//
// Asserts the SEO contract across every public route, using only the pure
// modules (lib/seo-copy.js, lib/seo-routes.js, lib/seo-descriptions.js,
// lib/god-menus.js, lib/seo-images.js) plus fs reads — lib/seo.js itself
// cannot be imported from node (it imports en.json without an import
// attribute), so layout/robots/sitemap behaviour is checked at the source
// level and by recomputing the same lists from the same pure tables.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { allGodMenuSatellites } from '../lib/god-menus.js';
import {
  OWNER_ONLY,
  NOINDEX_ROUTES,
  ROUTE_SEO,
  VIDEO_GAME_GENRES,
} from '../lib/seo-routes.js';
import {
  titleFor,
  descriptionFor,
  imageFor,
  keywordsFor,
  buildMetadata,
  videoGameJsonLd,
} from '../lib/seo-copy.js';
import { SEO_DESCRIPTIONS } from '../lib/seo-descriptions.js';
import { SEO_IMAGES } from '../lib/seo-images.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib/i18n/locales/en.json'), 'utf8'));
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const sats = allGodMenuSatellites();

function pageFile(route) {
  return (
    exists(`app/${route}/page.jsx`) ||
    exists(`app/${route}/page.tsx`)
  );
}

test('every satellite has a unique title and a unique per-page description', () => {
  const titles = new Map();
  const descriptions = new Map();
  for (const key of sats) {
    const title = titleFor(en, key);
    assert.ok(title && title !== key, `${key}: title must not fall back to the raw key`);
    assert.ok(!titles.has(title), `duplicate title "${title}": ${titles.get(title)} and ${key}`);
    titles.set(title, key);
    const desc = descriptionFor(en, key, '');
    assert.ok(desc.length >= 10 && desc.length <= 200, `${key}: description ${desc.length} chars`);
    assert.ok(!desc.includes('on the NEXUS VORTEX master hub'), `${key}: shared template suffix`);
    assert.ok(!desc.includes('135'), `${key}: stale 135 count`);
    // No code fragments leaking in from a page file (JSX/ternary scraps).
    assert.ok(!/[{}``]/.test(desc), `${key}: code fragment in description: ${desc}`);
    assert.ok(!desc.includes('setField') && !desc.includes('style='), `${key}: code fragment in description`);
    assert.ok(!descriptions.has(desc), `duplicate description: ${descriptions.get(desc)} and ${key}`);
    descriptions.set(desc, key);
  }
  assert.equal(titles.size, sats.length);
  assert.equal(descriptions.size, sats.length);
});

test('per-page description table covers every satellite and is unique', () => {
  for (const key of sats) {
    assert.ok(SEO_DESCRIPTIONS[key], `${key}: missing per-page description`);
  }
  const values = Object.values(SEO_DESCRIPTIONS);
  assert.equal(new Set(values).size, values.length, 'description table has duplicates');
});

test('ROUTE_SEO entries have unique titles/descriptions and sane sitemap flags', () => {
  const titles = new Map(sats.map((k) => [titleFor(en, k), k]));
  const descs = new Map(sats.map((k) => [descriptionFor(en, k, ''), k]));
  for (const [route, entry] of Object.entries(ROUTE_SEO)) {
    assert.ok(entry.title, `${route}: missing title`);
    assert.ok(entry.description && entry.description.length >= 10, `${route}: missing description`);
    assert.ok(!titles.has(entry.title), `duplicate title "${entry.title}": ${route}`);
    titles.set(entry.title, route);
    assert.ok(!descs.has(entry.description), `duplicate description: ${route}`);
    descs.set(entry.description, route);
    assert.equal(typeof entry.sitemap, 'boolean', `${route}: sitemap must be boolean`);
  }
});

test('buildMetadata emits canonical + OG + Twitter on every route shape', () => {
  const meta = buildMetadata({
    title: 'Enyo',
    description: 'Arena shooter.',
    url: 'https://olympusverse.com/enyo',
    image: { url: 'https://olympusverse.com/images/enyo/enyo-bg.webp' },
  });
  assert.equal(meta.alternates.canonical, 'https://olympusverse.com/enyo');
  assert.equal(meta.openGraph.title, 'Enyo | NEXUS VORTEX');
  assert.equal(meta.openGraph.description, 'Arena shooter.');
  assert.equal(meta.openGraph.url, 'https://olympusverse.com/enyo');
  assert.equal(meta.openGraph.images[0].url, 'https://olympusverse.com/images/enyo/enyo-bg.webp');
  assert.equal(meta.twitter.card, 'summary_large_image');
  assert.equal(meta.twitter.title, 'Enyo | NEXUS VORTEX');
  assert.deepEqual(meta.twitter.images, ['https://olympusverse.com/images/enyo/enyo-bg.webp']);
});

test('every OG image is a real house image that exists on disk', () => {
  assert.ok(exists('public/og-image.png'), 'house default OG image missing');
  for (const key of sats) {
    const img = imageFor(SEO_IMAGES, key);
    assert.ok(img.url.startsWith('https://olympusverse.com/'), `${key}: bad OG url ${img.url}`);
    const rel = img.url.replace('https://olympusverse.com/', '');
    assert.ok(
      rel === 'og-image.png' || rel.startsWith('images/'),
      `${key}: OG image must be the house default or a house image dir, got ${rel}`,
    );
    assert.ok(exists(`public/${rel}`), `${key}: OG image does not exist: public/${rel}`);
  }
  for (const route of Object.keys(ROUTE_SEO)) {
    const img = imageFor(SEO_IMAGES, route);
    const rel = img.url.replace('https://olympusverse.com/', '');
    assert.ok(exists(`public/${rel}`), `${route}: OG image does not exist: public/${rel}`);
  }
});

test('owner-only routes are out of the sitemap and out of search', () => {
  assert.ok(OWNER_ONLY.includes('ares'), 'ares must be owner-only');
  assert.ok(OWNER_ONLY.includes('agent-engine'), 'agent-engine must be owner-only');
  assert.ok(OWNER_ONLY.includes('agent-forge'), 'agent-forge must be owner-only');
  assert.ok(OWNER_ONLY.includes('miles-vault'), 'miles-vault must be owner-only');
  // Recompute the sitemap URL list from the same pure tables app/sitemap.js uses.
  const urls = new Set(['https://olympusverse.com']);
  for (const key of sats) {
    if (OWNER_ONLY.includes(key)) continue;
    urls.add(`https://olympusverse.com/${key}`);
  }
  for (const [route, entry] of Object.entries(ROUTE_SEO)) {
    if (!entry.sitemap || OWNER_ONLY.includes(route)) continue;
    urls.add(`https://olympusverse.com/${route}`);
  }
  assert.ok(urls.size > 250 && urls.size < 320, `sitemap size ${urls.size} out of range`);
  for (const url of urls) {
    assert.ok(!OWNER_ONLY.some((o) => url === `https://olympusverse.com/${o}`), `owner-only URL in sitemap: ${url}`);
  }
  for (const url of urls) {
    if (url === 'https://olympusverse.com') continue;
    const route = url.replace('https://olympusverse.com/', '');
    assert.ok(pageFile(route), `sitemap URL has no page file: ${url}`);
  }
  // The real app/robots.js and app/sitemap.js enforce the same rules.
  const robotsSrc = read('app/robots.js');
  assert.ok(robotsSrc.includes('OWNER_ONLY'), 'robots.js must disallow OWNER_ONLY');
  assert.ok(robotsSrc.includes('disallow'), 'robots.js must have a disallow list');
  const sitemapSrc = read('app/sitemap.js');
  assert.ok(sitemapSrc.includes('isOwnerOnly'), 'sitemap.js must filter owner-only routes');
  assert.ok(sitemapSrc.includes('ROUTE_SEO'), 'sitemap.js must list ROUTE_SEO public routes');
  assert.ok(exists('public/robots.txt'), 'public/robots.txt must exist — it is the ARES lure bait inventory (read by tests/ares-lure-integration.test.mjs); deleting it breaks that file at import. The SERVED /robots.txt comes from app/robots.js, which takes precedence.');
  const publicRobots = read('public/robots.txt');
  assert.ok(publicRobots.includes('Disallow: /.env'), 'lure robots.txt must still list the bait set');
  assert.ok(publicRobots.includes('Disallow: /mobile-admin'), 'lure robots.txt must still list the mobile bait paths');
});

test('noindex routes are never listed as public sitemap routes', () => {
  for (const route of NOINDEX_ROUTES) {
    const entry = ROUTE_SEO[route];
    assert.ok(!entry || entry.sitemap === false, `${route}: noindex route must not be sitemap:true`);
  }
});

test('home page SEO is about the hub and the Concourse', () => {
  const layout = read('app/layout.jsx');
  assert.ok(layout.includes("default: 'The Hub | NEXUS VORTEX'"), 'home title must be The Hub | NEXUS VORTEX');
  assert.ok(layout.includes('alternates: { canonical: SITE_URL }'), 'home needs its canonical');
  const desc = layout.match(/const SITE_DESCRIPTION = '([^']+)'/)[1];
  const og = layout.match(/const SITE_OG_DESCRIPTION = '([^']+)'/)[1];
  for (const copy of [desc, og]) {
    assert.ok(!copy.includes('135'), 'home copy must not carry the stale 135 count');
  }
  assert.ok(/hub/i.test(og) && /concourse/i.test(og), 'home OG description must carry hub + Concourse');
  assert.ok(/portal menu/i.test(og), 'home OG description must mention the portal menu');
  assert.ok(layout.includes('Concourse Orb opens the portal menu'), 'home OG image alt must carry the Concourse');
  const jsonLd = read('components/JsonLd.jsx');
  assert.ok(/hub/i.test(jsonLd) && /concourse/i.test(jsonLd), 'WebSite JSON-LD must describe the hub + Concourse');
});

test('every page route has a layout or page-level metadata (no route inherits the wrong canonical)', () => {
  const pages = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        if (name === 'api') continue;
        walk(full);
      } else if (name === 'page.jsx' || name === 'page.tsx') {
        pages.push(path.dirname(full));
      }
    }
  })(path.join(ROOT, 'app'));
  assert.ok(pages.length > 300, `expected 300+ page routes, found ${pages.length}`);
  const uncovered = [];
  for (const dir of pages) {
    let d = dir;
    let covered = false;
    while (d.startsWith(path.join(ROOT, 'app'))) {
      if (
        fs.existsSync(path.join(d, 'layout.jsx')) ||
        fs.existsSync(path.join(d, 'layout.tsx'))
      ) {
        covered = true;
        break;
      }
      if (d === path.join(ROOT, 'app')) break;
      d = path.dirname(d);
    }
    if (!covered) {
      const pageSrc = fs.readFileSync(path.join(dir, 'page.jsx'), 'utf8');
      if (pageSrc.includes('generateMetadata')) covered = true;
    }
    if (!covered) uncovered.push(path.relative(ROOT, dir));
  }
  assert.deepEqual(uncovered, [], `routes with no layout and no page metadata: ${uncovered.join(', ')}`);
});

test('no generated layout carries the old template suffix or a literal dynamic canonical', () => {
  const bad = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) {
        walk(full);
      } else if (name === 'layout.jsx' || name === 'layout.tsx') {
        const src = fs.readFileSync(full, 'utf8');
        if (src.includes('on the NEXUS VORTEX master hub')) bad.push(`${full}: template suffix`);
        if (src.includes('/u/[username]')) bad.push(`${full}: literal dynamic canonical`);
        if (src.includes('};;')) bad.push(`${full}: double semicolon`);
      }
    }
  })(path.join(ROOT, 'app'));
  assert.deepEqual(bad, [], bad.join('\n'));
});

test('every unambiguous game route gets VideoGame JSON-LD', () => {
  for (const [route, genre] of Object.entries(VIDEO_GAME_GENRES)) {
    const ld = videoGameJsonLd({
      name: titleFor(en, route),
      url: `https://olympusverse.com/${route}`,
      genre,
    });
    assert.equal(ld['@type'], 'VideoGame');
    assert.equal(ld.genre, genre);
    assert.ok(!('aggregateRating' in ld), `${route}: must not claim ratings`);
    assert.ok(!('offers' in ld), `${route}: must not claim prices`);
    // The route's layout must actually emit it.
    const layoutPath = exists(`app/${route}/layout.jsx`)
      ? `app/${route}/layout.jsx`
      : exists(`app/${route}/layout.tsx`)
        ? `app/${route}/layout.tsx`
        : null;
    assert.ok(layoutPath, `${route}: no layout to emit JSON-LD`);
    assert.ok(read(layoutPath).includes('routeJsonLd'), `${route}: layout does not emit routeJsonLd`);
  }
});

test('u/[username] has a real canonical + OG + Twitter, without doubling the brand', () => {
  const src = read('app/u/[username]/page.jsx');
  assert.ok(src.includes('alternates: { canonical: url }'), 'profile needs a real canonical');
  assert.ok(src.includes('openGraph'), 'profile needs OG tags');
  assert.ok(src.includes('twitter'), 'profile needs Twitter tags');
  assert.ok(
    !src.includes("title: `${p.display_name || p.username} | NEXUS VORTEX`"),
    'profile title must not carry the brand itself (the template adds it)',
  );
});

test('llms.txt exists, describes the hub, and leaves out what is not public', () => {
  assert.ok(exists('public/llms.txt'), 'public/llms.txt missing');
  const txt = read('public/llms.txt');
  assert.ok(/hub/i.test(txt), 'llms.txt must describe the hub');
  assert.ok(/concourse/i.test(txt), 'llms.txt must mention the Concourse');
  assert.ok(/two stages/i.test(txt), 'llms.txt must carry the two-stage money framing');
  for (const leftOut of ['Bolt', 'ARES']) {
    // Word-boundary match: "squares" is not ARES, "thunderbolt" is not Bolt.
    assert.ok(
      !new RegExp(`\\b${leftOut}\\b`, 'i').test(txt),
      `llms.txt must not mention what the source deliberately left out: ${leftOut}`,
    );
  }
  for (const leftOut of ['Land of the Dead', 'grapple', 'Quidditch', 'book selling', 'video call']) {
    assert.ok(
      !txt.toLowerCase().includes(leftOut.toLowerCase()),
      `llms.txt must not mention what the source deliberately left out: ${leftOut}`,
    );
  }
});

test('keywordsFor derives true keywords from a page’s own display copy', () => {
  assert.deepEqual(
    keywordsFor('Ice Hockey 6v6', '6v6 with goalies, real NHL rules.').slice(0, 5),
    ['ice', 'hockey', '6v6', 'goalies', 'real'],
  );
  const music = keywordsFor('Music', 'All your songs, in one place. Tap one to play.');
  assert.ok(music.includes('music') && music.includes('songs'), `music keywords: ${music}`);
  assert.deepEqual(keywordsFor(''), []);
  for (const kws of [keywordsFor('Hockey', '6v6 with goalies, real NHL rules.'), music]) {
    assert.ok(kws.length > 0 && kws.length <= 10, `keyword count ${kws.length}`);
    assert.equal(new Set(kws).size, kws.length, 'keywords must be unique');
    for (const w of kws) assert.equal(w, w.toLowerCase(), `keyword must be lowercase: ${w}`);
  }
});

test('buildMetadata emits a keywords meta tag', () => {
  const meta = buildMetadata({
    title: 'Enyo',
    description: 'Arena shooter.',
    url: 'https://olympusverse.com/enyo',
    image: { url: 'https://olympusverse.com/images/enyo/enyo-bg.webp' },
    keywords: ['arena', 'shooter'],
  });
  assert.deepEqual(meta.keywords, ['arena', 'shooter']);
  const bare = buildMetadata({
    title: 'Enyo',
    description: 'Arena shooter.',
    url: 'https://olympusverse.com/enyo',
    image: { url: 'https://olympusverse.com/images/enyo/enyo-bg.webp' },
  });
  assert.ok(!('keywords' in bare), 'no keywords key when none are passed');
});

test('no description is an error, status, or empty-state line', () => {
  const banned = [
    'could not', 'unavailable', 'try again', 'cancelled', 'did not answer',
    'not yet in the launcher', 'nothing in this wing', 'nothing filed yet',
    'nothing saved yet', 'no program of this kind', 'reduced motion on',
    'microphone unavailable', 'checkout cancelled', 'registry did not answer',
    'starter template', 'cleared in flips', 'of 100 universes visited',
    'zero network. files stay', 'speeds are illustrative', 'dismount — step off',
    'genesis • interconnection',
  ];
  for (const [key, desc] of Object.entries(SEO_DESCRIPTIONS)) {
    for (const phrase of banned) {
      assert.ok(
        !desc.toLowerCase().includes(phrase),
        `${key}: description still carries error/status copy: ${desc}`,
      );
    }
    assert.ok(!desc.startsWith(','), `${key}: description starts with a comma (fragment): ${desc}`);
    assert.ok(!desc.endsWith(':'), `${key}: description ends with a colon (fragment): ${desc}`);
  }
});

test('music has full SEO coverage', () => {
  assert.equal(titleFor(en, 'music'), 'Music', 'music title must come from the override (no sat.music.* in en.json)');
  const desc = SEO_DESCRIPTIONS['music'];
  assert.ok(desc, 'music needs a per-page description');
  assert.ok(desc.length >= 10 && desc.length <= 200, `music description ${desc.length} chars`);
  assert.ok(/songs/i.test(desc) && /spotify/i.test(desc), 'music description must name the songs and the services');
  assert.ok(exists('app/music/layout.jsx'), 'music needs a layout.jsx with generateMetadata');
  assert.ok(read('app/music/layout.jsx').includes("routeMetadata('music')"), 'music layout must call routeMetadata');
  const kws = keywordsFor(titleFor(en, 'music'), 'All your songs, in one place. Tap one to play.');
  assert.ok(kws.includes('music') && kws.includes('songs'), 'music keywords must carry music + songs');
});
