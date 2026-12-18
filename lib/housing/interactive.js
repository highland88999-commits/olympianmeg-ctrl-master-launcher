// lib/housing/interactive.js — guided finder, shortlist, compare,
// saved-search alerts and eligibility/affordability checklist logic
// for Omega Housing. Pure, so node tests exercise it directly. Same
// suite as Business Services / Education, adapted to listings.
//
// Honesty rules: reasons and checklist items come ONLY from fields a
// listing actually carries (title, price, beds, baths, sqft, type,
// section, location, distanceKm, source, postedAt, url). No price is
// invented for a listing that has none. Saved-search "alerts" are
// in-page only: when a saved search runs again, listings whose ids
// were not seen last time are flagged NEW. There is no email, text
// or push alert — the page says so plainly. Affordability uses the
// common 30%-of-income guideline and labels it a guideline, never a
// rule or an approval; the landlord/seller decides eligibility.

import { SECTIONS, PROPERTY_TYPES, typeLabel } from './taxonomy.js';

// --- guided finder -----------------------------------------------------------

export const FINDER_QUESTIONS = Object.freeze([
  {
    id: 'need',
    prompt: 'What do you need?',
    options: [
      { value: 'real-estate', label: 'Buy a home' },
      { value: 'rentals', label: 'Rent long-term' },
      { value: 'temporary', label: 'Stay a few nights' },
    ],
  },
  {
    id: 'beds',
    prompt: 'How many bedrooms, at least?',
    options: [
      { value: '', label: 'Any number' },
      { value: '1', label: '1 or more' },
      { value: '2', label: '2 or more' },
      { value: '3', label: '3 or more' },
      { value: '4', label: '4 or more' },
    ],
  },
  {
    id: 'budget',
    prompt: 'What is the most you want to pay?',
    // Values are ceilings in the section's own unit (total price for
    // buying, per month for renting, per night for stays). '0' = no cap.
    options: [
      { value: '0', label: 'No cap — show me everything' },
      { value: 'low', label: 'On the low side' },
      { value: 'mid', label: 'Middle of the road' },
      { value: 'high', label: 'Room to stretch' },
    ],
  },
  {
    id: 'distance',
    prompt: 'How far are you willing to go?',
    options: [
      { value: '10', label: 'Close (10 km)' },
      { value: '25', label: 'Within 25 km' },
      { value: '100', label: 'Within 100 km' },
      { value: 'anywhere', label: 'Anywhere' },
    ],
  },
]);

// Budget ceilings per section. Plain guideposts for sorting/filtering,
// stated on the page — not market claims.
export const BUDGET_CAPS = Object.freeze({
  'real-estate': { low: 250000, mid: 450000, high: 750000 },
  rentals: { low: 1000, mid: 1600, high: 2400 },
  temporary: { low: 100, mid: 180, high: 300 },
});

export function budgetCap(section, budget) {
  if (!budget || budget === '0') return null;
  const caps = BUDGET_CAPS[section];
  return caps && caps[budget] != null ? caps[budget] : null;
}

/** Translate finder answers into search controls. */
export function finderToSearch(answers = {}) {
  const section = SECTIONS.some((s) => s.id === answers.need) ? answers.need : 'real-estate';
  const cap = budgetCap(section, answers.budget);
  return {
    section,
    beds: answers.beds || '',
    maxPrice: cap != null ? String(cap) : '',
    radiusId: ['10', '25', '100', 'anywhere'].includes(answers.distance) ? answers.distance : '25',
  };
}

/**
 * Score listings against finder answers, best first, each with
 * plain-English reasons from its own data. Listings over the budget
 * cap or under the bedroom floor are dropped ONLY when the listing
 * actually states that field — an unstated price is never treated
 * as zero or as over budget; it stays, with the reason saying the
 * price is not listed.
 */
export function matchListings(answers = {}, listings = []) {
  const section = answers.need || null;
  const minBeds = answers.beds ? Number(answers.beds) : null;
  const cap = budgetCap(section, answers.budget);
  const out = [];
  for (const listing of listings) {
    if (!listing || !listing.id) continue;
    if (section && listing.section && listing.section !== section) continue;
    if (minBeds != null && listing.beds != null && listing.beds < minBeds) continue;
    const price = listing.price && listing.price.min != null ? listing.price.min : null;
    if (cap != null && price != null && price > cap) continue;
    const reasons = [];
    let score = 0;
    if (section && listing.section === section) {
      reasons.push(SECTIONS.find((s) => s.id === section)?.hint || 'Matches what you need');
      score += 2;
    }
    if (minBeds != null && listing.beds != null) {
      reasons.push(`${listing.beds} bedroom${listing.beds === 1 ? '' : 's'}`);
      score += 2;
    }
    if (cap != null && price != null) {
      reasons.push('Inside your budget cap');
      score += 3;
    } else if (price == null) {
      reasons.push('Price not listed — ask the source');
    }
    if (listing.distanceKm != null && Number.isFinite(listing.distanceKm)) {
      reasons.push(listing.distanceKm < 1
        ? `${Math.round(listing.distanceKm * 1000)} m away`
        : `${Math.round(listing.distanceKm)} km away`);
      score += Math.max(0, 3 - listing.distanceKm / 25);
    }
    const type = typeLabel(listing.type);
    if (type) reasons.push(type);
    out.push({ listing, score, reasons });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}

// --- shortlist (full snapshots, so saves survive a new search) --------------

export const SHORTLIST_KEY = 'olympus:housing:shortlist';
export const LEGACY_SAVED_KEY = 'olympus:housing:saved';
export const COMPARE_KEY = 'olympus:housing:compare';
export const SAVED_SEARCHES_KEY = 'olympus:housing:saved-searches';
export const CHECKLIST_KEY = 'olympus:housing:checklists';
export const MAX_COMPARE = 3;

/** Keep only the fields the page renders — a snapshot, not a copy of the source. */
export function listingSnapshot(listing) {
  if (!listing || !listing.id) return null;
  return {
    id: listing.id,
    title: listing.title || 'Untitled listing',
    section: listing.section || null,
    type: listing.type || null,
    price: listing.price || null,
    beds: listing.beds ?? null,
    baths: listing.baths ?? null,
    sqft: listing.sqft ?? null,
    location: listing.location || null,
    distanceKm: listing.distanceKm ?? null,
    description: listing.description || null,
    source: listing.source || null,
    postedAt: listing.postedAt || null,
    url: listing.url || null,
    attribution: listing.attribution || null,
    savedAt: new Date().toISOString(),
  };
}

export function toggleShortlist(shortlist = [], listing) {
  const snap = listingSnapshot(listing);
  if (!snap) return shortlist;
  return shortlist.some((l) => l.id === snap.id)
    ? shortlist.filter((l) => l.id !== snap.id)
    : [snap, ...shortlist];
}

/** Compare holds at most MAX_COMPARE ids; a 4th add is refused, not swapped. */
export function toggleCompare(compare = [], listingId) {
  if (!listingId) return { compare, refused: false };
  if (compare.includes(listingId)) {
    return { compare: compare.filter((id) => id !== listingId), refused: false };
  }
  if (compare.length >= MAX_COMPARE) return { compare, refused: true };
  return { compare: [...compare, listingId], refused: false };
}

// --- saved searches + honest in-page alerts ----------------------------------

export function searchSignature(criteria = {}) {
  return [
    criteria.section || '', criteria.query || '', criteria.place || '',
    criteria.radiusId || '', criteria.minPrice || '', criteria.maxPrice || '',
    criteria.beds || '', criteria.type || '',
  ].join('|');
}

export function makeSavedSearch(criteria = {}, seenIds = [], now = new Date()) {
  return {
    id: `search-${now.getTime()}`,
    name: criteria.name || defaultSearchName(criteria),
    criteria: { ...criteria },
    seenIds: [...seenIds],
    savedAt: now.toISOString(),
    lastCheckedAt: now.toISOString(),
  };
}

export function defaultSearchName(criteria = {}) {
  const section = SECTIONS.find((s) => s.id === criteria.section)?.label || 'Housing';
  const place = criteria.place ? ` near ${criteria.place}` : '';
  const beds = criteria.beds ? `, ${criteria.beds}+ bd` : '';
  return `${section}${place}${beds}`;
}

/**
 * Which of these listings are new to a saved search? Returns the new
 * ids and the updated saved search (seen set + last-checked time).
 * This is the whole "alert": flagged on this page when the search
 * runs again. Nothing is emailed or pushed.
 */
export function checkSavedSearch(saved, listings = [], now = new Date()) {
  const seen = new Set(saved?.seenIds || []);
  const newIds = listings.filter((l) => l && l.id && !seen.has(l.id)).map((l) => l.id);
  const updated = {
    ...saved,
    seenIds: [...new Set([...seen, ...listings.map((l) => l && l.id).filter(Boolean)])],
    lastCheckedAt: now.toISOString(),
  };
  return { newIds, updated };
}

// --- eligibility + affordability checklist ------------------------------------

/**
 * Plain checklist for one listing. Items that depend on facts the
 * listing does not state are phrased as questions to ask the source,
 * never as facts. Eligibility is the landlord's/seller's call.
 */
export function checklistFor(listing) {
  if (!listing) return [];
  const items = [];
  const price = listing.price && listing.price.min != null ? listing.price.min : null;
  items.push(price != null
    ? { id: 'price', label: 'Confirm the price is still current with the source' }
    : { id: 'price', label: 'Ask the source for the price — this listing does not state one' });
  if (listing.section === 'rentals') {
    items.push(
      { id: 'term', label: 'Ask the lease term and move-in date' },
      { id: 'utilities', label: 'Ask which utilities are included (heat, water, power, internet)' },
      { id: 'deposit', label: 'Ask the damage deposit and what it covers' },
      { id: 'pets', label: 'Ask about pets, parking and laundry if they matter to you' },
      { id: 'docs', label: 'Have ID, income proof and references ready if you apply' },
    );
  } else if (listing.section === 'temporary') {
    items.push(
      { id: 'dates', label: 'Confirm your dates are available' },
      { id: 'cancel', label: 'Check the cancellation terms before you pay' },
      { id: 'fees', label: 'Ask about extra fees (cleaning, taxes, parking)' },
    );
  } else {
    items.push(
      { id: 'mortgage', label: 'Talk to a lender about pre-approval before you offer' },
      { id: 'taxes', label: 'Ask about property taxes, condo fees and utilities' },
      { id: 'inspect', label: 'Plan a viewing and, before buying, a home inspection' },
      { id: 'closing', label: 'Ask about closing costs and possession date' },
    );
  }
  items.push({ id: 'view', label: 'See it in person (or by video) before sending any money' });
  return items;
}

/**
 * Affordability read for a monthly price against monthly income.
 * 30% is a common guideline, labelled as one. Returns null when
 * either number is missing — never a guessed verdict.
 */
export function affordability(monthlyPrice, monthlyIncome) {
  const price = Number(monthlyPrice);
  const income = Number(monthlyIncome);
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(income) || income <= 0) return null;
  const pct = Math.round((price / income) * 100);
  const guideline = Math.round(income * 0.3);
  return {
    pct,
    guideline,
    withinGuideline: price <= guideline,
    label: pct <= 30
      ? `About ${pct}% of that income — inside the common 30% guideline.`
      : `About ${pct}% of that income — above the common 30% guideline (about $${guideline.toLocaleString('en-CA')}/mo). A guideline, not a rule.`,
  };
}

export { PROPERTY_TYPES };
