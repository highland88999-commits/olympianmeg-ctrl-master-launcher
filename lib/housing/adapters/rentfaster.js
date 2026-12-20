// lib/housing/adapters/rentfaster.js — RentFaster.ca rentals (live, keyless).
//
// RentFaster is Canada's rental portal (Alberta-born, strongest in the
// West). Its own site is a thin client over a public JSON feed:
//   GET https://www.rentfaster.ca/api/search.json?city_id=2&cur_page=1
// Verified live Dec 20, 2026 from the VM: Edmonton (city_id 2) returned
// total 4218 real rentals, 48/page, price/beds/baths/address/photo/link/
// date/coords on every row. robots.txt (read same day): Allow: / for all
// agents except a short disallow list that does not include /api/ —
// /listing_photos/ is disallowed for crawling, so we never fetch photos
// ourselves; the card hotlinks the thumbnail URL the feed itself gives,
// and View opens the listing's own RentFaster page. Attribution on every
// card. One feed call per search, cached 15 minutes per city+page, honest
// User-Agent with contact. No landlord phone/email is carried through —
// contact happens on RentFaster's page, not scraped into Olympus.
//
// city_id is numeric and cities[] is ignored by the feed (verified: it
// echoes the param but returns Calgary). Known ids verified live:
// 1 Calgary, 2 Edmonton, 3 Regina, 4 Saskatoon, 5 Winnipeg, 6 Vancouver,
// 7 Toronto. Any other place resolves to the nearest of those by
// coordinates and the route widens the radius + says so — never a silent
// wrong-city result: listings keep their real city on the card.

import { fetchJson, normalizeListing } from './common.js';

export const RENTFASTER_CITIES = [
  { id: 1, name: 'Calgary', region: 'Alberta', lat: 51.0447, lon: -114.0719 },
  { id: 2, name: 'Edmonton', region: 'Alberta', lat: 53.5461, lon: -113.4938 },
  { id: 3, name: 'Regina', region: 'Saskatchewan', lat: 50.4452, lon: -104.6189 },
  { id: 4, name: 'Saskatoon', region: 'Saskatchewan', lat: 52.1332, lon: -106.67 },
  { id: 5, name: 'Winnipeg', region: 'Manitoba', lat: 49.8951, lon: -97.1384 },
  { id: 6, name: 'Vancouver', region: 'British Columbia', lat: 49.2827, lon: -123.1207 },
  { id: 7, name: 'Toronto', region: 'Ontario', lat: 43.6532, lon: -79.3832 },
];

export function resolveRentFasterCity({ location = '', lat = null, lon = null } = {}) {
  const place = String(location || '').toLowerCase();
  const named = RENTFASTER_CITIES.find((c) => place.includes(c.name.toLowerCase()));
  if (named) return { ...named, exact: true };
  if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)) && lat != null && lon != null) {
    let best = null;
    for (const c of RENTFASTER_CITIES) {
      const d = Math.hypot(Number(lat) - c.lat, Number(lon) - c.lon);
      if (!best || d < best.d) best = { ...c, d };
    }
    return { ...best, exact: false };
  }
  // No place at all: Edmonton is Housing's default rental city.
  return { ...RENTFASTER_CITIES[1], exact: false };
}

function parseRange(raw) {
  if (raw == null) return null;
  const nums = String(raw).replace(/,/g, '').match(/\d+(?:\.\d+)?/g);
  if (!nums) return /studio/i.test(String(raw)) ? { min: 0, max: 0 } : null;
  const vals = nums.map(Number).filter((n) => Number.isFinite(n));
  if (/studio/i.test(String(raw))) vals.push(0); // 'studio - 2' means 0–2 beds
  if (!vals.length) return null;
  return { min: Math.min(...vals), max: Math.max(...vals) };
}

const TYPE_MAP = [
  [/townhouse|townhome/i, 'townhouse'],
  [/duplex|triplex|fourplex/i, 'duplex'],
  [/condo|apartment|loft|suite|basement|main floor/i, 'condo'],
  [/house|bungalow|cottage/i, 'house'],
];

export function parseRentFasterPayload(payload) {
  const rows = Array.isArray(payload?.listings) ? payload.listings : [];
  const out = [];
  for (const r of rows) {
    if (!r || r.id == null) continue;
    const price = parseRange(r.price);
    // Junk rows: $0/$1 placeholders are not real rent.
    if (price && price.max <= 1) continue;
    const beds = parseRange(r.bedrooms ?? r.beds);
    const baths = parseRange(r.baths);
    const sqft = parseRange(r.sq_feet);
    const typeHit = TYPE_MAP.find(([re]) => re.test(String(r.type || '')));
    const link = typeof r.link === 'string' && r.link.startsWith('/properties/')
      ? `https://www.rentfaster.ca${r.link}` : null;
    const bits = [
      r.type || null,
      r.community ? `in ${r.community}` : null,
      r.availability ? `Available: ${r.availability}` : null,
      Array.isArray(r.utilities_included) && r.utilities_included.length
        ? `Utilities included: ${r.utilities_included.join(', ')}` : null,
      r.cats || r.dogs ? `Pets: ${[r.cats ? 'cats' : null, r.dogs ? 'dogs' : null].filter(Boolean).join(' + ')}` : null,
    ].filter(Boolean);
    out.push(normalizeListing({
      id: `rentfaster:${r.id}`,
      source: 'rentfaster',
      section: 'rentals',
      title: String(r.title || r.address || 'Rental listing').replace(/\s+/g, ' ').trim(),
      price: price ? { min: price.min, max: price.max, currency: 'CAD', unit: 'monthly' } : null,
      beds: beds ? beds.min : null,
      bedsMax: beds ? beds.max : null,
      baths: baths ? baths.min : null,
      sqft: sqft ? sqft.min : null,
      type: typeHit ? typeHit[1] : null,
      address: r.address || null,
      photo: typeof r.thumb === 'string' && /^https:\/\//.test(r.thumb) ? r.thumb : null,
      location: {
        city: r.city || null,
        region: r.province || null,
        country: 'Canada',
        lat: Number.isFinite(Number(r.latitude)) && r.latitude != null ? Number(r.latitude) : null,
        lon: Number.isFinite(Number(r.longitude)) && r.longitude != null ? Number(r.longitude) : null,
      },
      url: link,
      description: bits.join(' · '),
      postedAt: typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(r.date) ? r.date : null,
      attribution: { label: 'Listings by RentFaster.ca', url: 'https://www.rentfaster.ca/' },
    }));
  }
  return out;
}

// 15-minute in-process cache: one feed call per city+page per quarter
// hour, however many people search. Fair use, fast repeat searches.
const cache = new Map();
const CACHE_MS = 15 * 60 * 1000;

export async function fetchListings({ location = '', lat = null, lon = null } = {}) {
  const city = resolveRentFasterCity({ location, lat, lon });
  const key = `city:${city.id}`;
  const hit = cache.get(key);
  let payload;
  if (hit && Date.now() - hit.at < CACHE_MS) {
    payload = hit.payload;
  } else {
    payload = await fetchJson(
      `https://www.rentfaster.ca/api/search.json?city_id=${city.id}&cur_page=1`,
      { headers: { 'User-Agent': 'OmegaHousing/1.0 (olympusverse.com; contact: olympiannexus@gmail.com)' }, timeoutMs: 15000 },
    );
    cache.set(key, { at: Date.now(), payload });
  }
  const listings = parseRentFasterPayload(payload);
  // Attach the honest total + which city actually answered, for the
  // status line ("RentFaster.ca: 48 shown of 4,218 in Edmonton").
  listings.total = Number.isFinite(Number(payload?.total)) ? Number(payload.total) : listings.length;
  listings.cityName = city.name;
  listings.cityExact = city.exact;
  return listings; // full feed page (48); the route slices to the limit
}
