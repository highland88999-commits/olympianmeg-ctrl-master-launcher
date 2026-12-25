// lib/browsers-castle/address.js — Browser's Castle address law
// (Merlin Dec 25 2026 footage: Google 401 in the frame, canada.ca
// a blank white page, address bar squeezed to "https:").
//
// Checked first: Google Search sends X-Frame-Options SAMEORIGIN,
// so framing a Google search can never work — it rendered
// Google's 401 error page inside the castle. Search now runs
// through the castle's own search route and renders native
// results; the frame only ever carries real addresses.
//
// Frame-refusing hosts (X-Frame-Options / frame-ancestors deny)
// render as a blank white page in an iframe and the load event
// still fires, so detection after the fact is unreliable —
// Safari included. Known refusers get the honest fallback
// immediately, before any frame is created.

const FRAME_REFUSING_SUFFIXES = [
  // Search engines refuse framing (verified google.com
  // SAMEORIGIN Dec 25 2026).
  "google.com",
  "google.ca",
  "google.co.uk",
  "bing.com",
  "duckduckgo.com",
  "search.brave.com",
  "ecosia.org",
  "startpage.com",
  "yahoo.com",
  // Social / account sites refuse framing.
  "facebook.com",
  "instagram.com",
  "x.com",
  "twitter.com",
  "linkedin.com",
  "tiktok.com",
  "reddit.com",
  // Video / shopping / code.
  "youtube.com",
  "netflix.com",
  "amazon.com",
  "amazon.ca",
  "github.com",
  // Reference + government (canada.ca framed blank white in
  // Merlin's Dec 25 footage; wikipedia frame-ancestors 'self').
  "wikipedia.org",
  "canada.ca",
  "gc.ca",
];

function hostMatches(host, suffix) {
  return host === suffix || host.endsWith(`.${suffix}`);
}

/** True when this URL is known to refuse being framed. */
export function frameRefusingUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  // YouTube embeds are built for framing; watch pages are not.
  if (hostMatches(parsed.hostname, "youtube.com") && parsed.pathname.startsWith("/embed/")) {
    return false;
  }
  if (hostMatches(parsed.hostname, "youtube-nocookie.com")) return false;
  return FRAME_REFUSING_SUFFIXES.some((s) => hostMatches(parsed.hostname, s));
}

const HOST_RE =
  /^(localhost|\d{1,3}(\.\d{1,3}){3}|[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+)(:\d{1,5})?([/?#]\S*)?$/i;

/**
 * Resolve what the user typed into either a real address or a
 * search. Full URLs keep their path, query, and hash (the old
 * regex dropped anything with ? = # into a Google search).
 */
export function resolveAddress(raw) {
  const q = String(raw || "").trim();
  if (!q) return null;
  if (/^https?:\/\//i.test(q)) {
    try {
      return { kind: "url", url: new URL(q).toString() };
    } catch {
      return { kind: "search", query: q };
    }
  }
  // A bare host (optionally with port/path/query) is an address.
  // It must contain a dot (or be localhost / an IP) and no spaces.
  if (!/\s/.test(q) && HOST_RE.test(q) && (q.includes(".") || /^localhost(:|\/|$)/i.test(q))) {
    try {
      return { kind: "url", url: new URL(`https://${q}`).toString() };
    } catch {
      /* fall through to search */
    }
  }
  return { kind: "search", query: q };
}

export function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// --- Castle search results parsing (DuckDuckGo Lite HTML) ---

function decodeEntities(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function unwrapResultHref(href) {
  const clean = String(href || "").replace(/&amp;/g, "&");
  try {
    const parsed = new URL(clean.startsWith("//") ? `https:${clean}` : clean);
    const target = parsed.searchParams.get("uddg");
    if (target) return target;
    return parsed.toString();
  } catch {
    return null;
  }
}

/** Parse DuckDuckGo Lite result HTML into [{title, url, snippet}]. */
export function parseSearchResults(html, limit = 10) {
  const source = String(html || "");
  const linkRe =
    /<a[^>]*href=(?:"([^"]*)"|'([^']*)')[^>]*class=['"]result-link['"][^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRe = /class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/(?:td|div|span)>/gi;
  const snippets = [];
  let sm;
  while ((sm = snippetRe.exec(source)) !== null) snippets.push(decodeEntities(sm[1]));

  const results = [];
  let m;
  while ((m = linkRe.exec(source)) !== null && results.length < limit) {
    const url = unwrapResultHref(m[1] || m[2]);
    const title = decodeEntities(m[3]);
    if (!url || !title || !/^https?:\/\//i.test(url)) continue;
    results.push({ title, url, snippet: snippets[results.length] || "" });
  }
  return results;
}

/** Parse Bing result HTML into [{title, url, snippet}] (fallback
 * source when DuckDuckGo challenges the castle's server). */
export function parseBingResults(html, limit = 10) {
  const blocks = String(html || "").split(/<li class="b_algo"/i).slice(1);
  const results = [];
  for (const block of blocks) {
    if (results.length >= limit) break;
    const link = block.match(/<a class="tilk"[^>]*href="([^"]+)"/i);
    const heading = block.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const caption = block.match(/class="b_caption"><p[^>]*>([\s\S]*?)<\/p>/i);
    if (!link || !heading) continue;
    const url = decodeEntities(link[1]);
    const title = decodeEntities(heading[1]);
    if (!/^https?:\/\//i.test(url) || !title) continue;
    if (results.some((r) => r.url === url)) continue;
    results.push({ title, url, snippet: caption ? decodeEntities(caption[1]) : "" });
  }
  return results;
}
