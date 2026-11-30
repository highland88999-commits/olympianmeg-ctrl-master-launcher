/*
 * MIDDLE-EARTH — THE SHIRE MARKET: loot marketplace + forge.
 *
 * Merlin, Nov 30 ~01:41: "We need a marketplace here where users
 * can trade their collections from fallen orcs and creatures...
 * either forge better weapons, create a shield and upgrade its
 * health??"
 *
 * The market is a VENDOR forge, not player-to-player trading:
 * the player trades hunt collections (orc loot + dragon loot) and
 * gold to the Shire market for crafted gear. P2P trading needs
 * server matching work and is NOT built here — his call.
 *
 * PURE module: catalogue, affordability, forge math, market
 * record. No DOM, no window at import time (the API route imports
 * this). Numbers are PROVISIONAL — Merlin's call; they live here
 * and in the tests, nowhere else.
 *
 * ECONOMY — two purses, both real:
 *   loot:  backpack materials (orc-hide / orc-tooth / orc-bone /
 *          crude-iron / dragon-scale / fire-orb) — removed from
 *          the record by the forge transaction.
 *   gold:  the server ledger balance — debited ONLY by the API
 *          route (lib/economy/ledger.js debitGold, idempotent
 *          idemKey). This module never touches gold itself; it
 *          only prices it, and the caller passes the live balance
 *          in for the affordability check.
 *
 * WEAPONS: minted as backpack weapon entries through createItem,
 * so the reticle law stamps meta.reticle on entry and
 * equippedDamageForSlot reads meta.damage — a forged blade
 * replaces the hero's native number the moment it is equipped.
 * Natives for reference: heroes' melee 30/36/44, bows 26/34.
 *
 * SHIELD: not a backpack item — it lives in the market record
 * (localStorage, the campaign pattern: per-user, no new SQL).
 * tier 0 = no shield. The pool is runtime state in the page:
 * full on entry, absorbs damage first, regens out of combat.
 */

import { addItem, countItem, createItem, removeItem } from '../../lib/backpack/backpack.js';

export const MARKET_KEY = 'olympus:middleearth:market';

/* Loot the market accepts, by backpack item id. */
export const MARKET_MATERIALS = {
  'orc-hide': 'Orc Hide',
  'orc-tooth': 'Orc Tooth',
  'orc-bone': 'Orc Bone',
  'crude-iron': 'Crude Iron',
  'orcish-scrap': 'Orcish Scrap',
  'dragon-scale': 'Dragon Scale',
  'fire-orb': 'Fire Orb',
};

const M = (id, qty) => ({ id, qty });

/* ---------------- weapon catalogue ----------------
 * cost: { materials: [{ id, qty }], gold } — PROVISIONAL. */
export const MARKET_WEAPONS = [
  {
    id: 'shire-blade', kind: 'weapon', name: 'Shire-forged Blade',
    weaponClass: 'blade', damage: 46, rarity: 'common',
    cost: { materials: [M('orc-hide', 6), M('crude-iron', 4)], gold: 25 },
    blurb: 'Good Shire steel, hammered over an orc-hide grip.',
  },
  {
    id: 'gondorian-longsword', kind: 'weapon', name: 'Gondorian Longsword',
    weaponClass: 'blade', damage: 56, rarity: 'uncommon',
    cost: { materials: [M('orc-hide', 4), M('orc-tooth', 6), M('crude-iron', 6)], gold: 60 },
    blurb: 'A white-tree blade — long, true, and thirsty for orcs.',
  },
  {
    id: 'elven-warblade', kind: 'weapon', name: 'Elven Warblade',
    weaponClass: 'blade', damage: 68, rarity: 'rare',
    cost: { materials: [M('orc-hide', 8), M('orc-bone', 6), M('dragon-scale', 4)], gold: 120 },
    blurb: 'Elven steel that hums near the enemy. Dragons fear it.',
  },
  {
    id: 'mirkwood-bow', kind: 'weapon', name: 'Mirkwood Bow',
    weaponClass: 'bow', damage: 38, rarity: 'common',
    cost: { materials: [M('orc-bone', 6), M('crude-iron', 4)], gold: 25 },
    blurb: 'Yew from the dark wood, strung with spider-silk.',
  },
  {
    id: 'lothlorien-longbow', kind: 'weapon', name: 'Lothlórien Longbow',
    weaponClass: 'bow', damage: 48, rarity: 'uncommon',
    cost: { materials: [M('orc-tooth', 6), M('orc-bone', 6), M('fire-orb', 2)], gold: 60 },
    blurb: 'Mallorn wood that never misses the dark.',
  },
  {
    id: 'galadhrim-bow', kind: 'weapon', name: 'Galadhrim Bow',
    weaponClass: 'bow', damage: 58, rarity: 'rare',
    cost: { materials: [M('orc-bone', 8), M('dragon-scale', 4), M('fire-orb', 2)], gold: 120 },
    blurb: 'The Galadhrim’s own — the arrow knows where to go.',
  },
];

export const MARKET_WEAPON_BY_ID = new Map(MARKET_WEAPONS.map((w) => [w.id, w]));

/* ---------------- shield tiers ----------------
 * tier 0 = no shield. CREATE buys tier 1; each UPGRADE buys the
 * next tier and replaces the pool. Costs PROVISIONAL. */
export const SHIELD_TIERS = [
  null,
  {
    tier: 1, id: 'shield-t1', name: "Warden's Shield", pool: 40,
    cost: { materials: [M('orc-hide', 8), M('crude-iron', 4)], gold: 30 },
    blurb: 'Hide-bound oak and iron. It takes the blow so you don’t.',
  },
  {
    tier: 2, id: 'shield-t2', name: "Stout Warden's Shield", pool: 90,
    cost: { materials: [M('orc-hide', 6), M('orc-tooth', 6)], gold: 60 },
    blurb: 'Bound twice over — the hide is orc, the will is yours.',
  },
  {
    tier: 3, id: 'shield-t3', name: 'Bulwark of the Shire', pool: 150,
    cost: { materials: [M('orc-bone', 8), M('dragon-scale', 4)], gold: 100 },
    blurb: 'Dragon-scale facing. It has never been broken.',
  },
];

/** Shield pool (max absorb) for a tier, or 0 with no shield. */
export function shieldPoolForTier(tier) {
  const t = SHIELD_TIERS[tier | 0];
  return t ? t.pool : 0;
}

/** All forgeable recipes, weapons + shield steps, in shelf order. */
export function marketRecipes() {
  const out = MARKET_WEAPONS.map((w) => ({ ...w }));
  for (let t = 1; t <= 3; t++) {
    const s = SHIELD_TIERS[t];
    out.push({
      id: s.id, kind: 'shield', name: s.name, tier: t, pool: s.pool,
      cost: s.cost, blurb: s.blurb, requiresTier: t - 1,
    });
  }
  return out;
}

/** One recipe by id (weapon or shield step), or null. */
export function recipeById(id) {
  if (typeof id !== 'string' || !id) return null;
  const w = MARKET_WEAPON_BY_ID.get(id);
  if (w) return { ...w };
  for (let t = 1; t <= 3; t++) {
    const s = SHIELD_TIERS[t];
    if (s.id === id) {
      return {
        id: s.id, kind: 'shield', name: s.name, tier: t, pool: s.pool,
        cost: s.cost, blurb: s.blurb, requiresTier: t - 1,
      };
    }
  }
  return null;
}

/** The shield step the player can buy next, or null at tier 3. */
export function nextShieldRecipe(market) {
  const tier = market && Number.isFinite(market.shieldTier) ? market.shieldTier | 0 : 0;
  if (tier >= 3) return null;
  return recipeById(SHIELD_TIERS[tier + 1].id);
}

/* ---------------- affordability ---------------- */

/**
 * Can this record + gold balance pay this recipe's costs?
 * Returns { ok, missing: [{ item | 'gold', need, held }] } — the
 * full shortfall list, so the market can say exactly what is
 * lacking instead of a bare "no". Shield steps also check the
 * current tier (requiresTier).
 */
export function marketAffordability(record, gold, recipe, market) {
  const missing = [];
  if (!recipe) return { ok: false, missing: [{ item: 'recipe', need: 1, held: 0 }] };
  if (recipe.kind === 'shield') {
    const tier = market && Number.isFinite(market.shieldTier) ? market.shieldTier | 0 : 0;
    if (tier !== recipe.requiresTier) {
      missing.push({ item: 'shield-tier', need: recipe.requiresTier, held: tier });
    }
  }
  const balance = Math.max(0, Math.floor(Number(gold) || 0));
  if (recipe.cost.gold > balance) {
    missing.push({ item: 'gold', need: recipe.cost.gold, held: balance });
  }
  for (const m of recipe.cost.materials) {
    const held = countItem(record, m.id);
    if (held < m.qty) missing.push({ item: m.id, need: m.qty, held });
  }
  return { ok: missing.length === 0, missing };
}

/* ---------------- forge math (pure) ---------------- */

/** A backpack weapon entry for a market weapon — through
 * createItem, so the reticle law stamps meta.reticle on entry
 * and meta.damage rides for equippedDamageForSlot. */
export function marketWeaponItemFor(weapon) {
  if (!weapon || weapon.kind !== 'weapon') return null;
  return createItem({
    id: weapon.id,
    kind: 'weapon',
    name: weapon.name,
    meta: {
      weaponClass: weapon.weaponClass,
      damage: weapon.damage,
      rarity: weapon.rarity,
      source: 'shire-market-forge',
    },
  });
}

/**
 * Pay a recipe's MATERIALS out of a record and shelve the forged
 * weapon (weapons only — shield steps carry no backpack item;
 * the tier is the market record's work). PURE. Gold is NOT
 * debited here — the API route debits it (ledger) and only calls
 * this after the debit succeeds. An idemKey, when given, is
 * recorded in the record's forgeKeys (the house idempotency
 * pattern) so a retried forge never mints twice. Returns
 * { ok, record, missing } or { ok: false, record (unchanged),
 * missing }.
 */
export function applyMarketForgeToRecord(record, recipe, idemKey) {
  if (!recipe || recipe.kind !== 'weapon') {
    return { ok: false, record, missing: [{ item: 'recipe', need: 1, held: 0 }] };
  }
  const afford = marketAffordability(record, Number.POSITIVE_INFINITY, recipe, null);
  if (!afford.ok) return { ok: false, record, missing: afford.missing };
  let next = record;
  for (const m of recipe.cost.materials) {
    next = removeItem(next, m.id, m.qty);
  }
  const item = marketWeaponItemFor(recipe);
  next = addItem(next, item, 1);
  if (typeof idemKey === 'string' && idemKey && !next.forgeKeys.includes(idemKey)) {
    next = { ...next, forgeKeys: [idemKey, ...next.forgeKeys].slice(0, 24) };
  }
  return { ok: true, record: next, missing: [] };
}

/**
 * Pay a shield step's MATERIALS out of a record. PURE. Gold is
 * the route's work; the tier is the market record's work (the
 * caller saves nextMarket). Returns { ok, record, missing }.
 */
export function applyShieldMaterialsToRecord(record, recipe, idemKey) {
  if (!recipe || recipe.kind !== 'shield') {
    return { ok: false, record, missing: [{ item: 'recipe', need: 1, held: 0 }] };
  }
  const afford = marketAffordability(record, Number.POSITIVE_INFINITY, recipe, null);
  if (!afford.ok) return { ok: false, record, missing: afford.missing };
  let next = record;
  for (const m of recipe.cost.materials) {
    next = removeItem(next, m.id, m.qty);
  }
  if (typeof idemKey === 'string' && idemKey && !next.forgeKeys.includes(idemKey)) {
    next = { ...next, forgeKeys: [idemKey, ...next.forgeKeys].slice(0, 24) };
  }
  return { ok: true, record: next, missing: [] };
}

/* ---------------- shield runtime (pure) ---------------- */

/** Absorb incoming damage with the shield pool first.
 * Returns { absorbed, remaining, pool }. */
export function absorbShield(pool, dmg) {
  const p = Math.max(0, Number(pool) || 0);
  const d = Math.max(0, Number(dmg) || 0);
  const absorbed = Math.min(p, d);
  return { absorbed, remaining: d - absorbed, pool: p - absorbed };
}

/** Pool regen out of combat: 2/s after 5 s without a hit.
 * Returns the new pool (capped at maxPool). */
export function shieldRegen(pool, maxPool, dt, sinceHitMs) {
  const p = Math.max(0, Number(pool) || 0);
  const max = Math.max(0, Number(maxPool) || 0);
  if (sinceHitMs < 5000 || p >= max) return p;
  return Math.min(max, p + 2 * Math.max(0, Number(dt) || 0));
}

/* ---------------- market record (localStorage, campaign pattern) ---------------- */

export function createMarket() {
  return { shieldTier: 0, forged: {} };
}

export function sanitizeMarketState(raw) {
  const out = createMarket();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const tier = Number(raw.shieldTier);
  out.shieldTier = Number.isFinite(tier) ? Math.max(0, Math.min(3, tier | 0)) : 0;
  if (raw.forged && typeof raw.forged === 'object' && !Array.isArray(raw.forged)) {
    for (const k of Object.keys(raw.forged)) {
      const n = Number(raw.forged[k]);
      if (Number.isFinite(n) && n > 0) out.forged[k] = Math.floor(n);
    }
  }
  return out;
}

/** Record one forged recipe (weapon count, or the shield tier). */
export function recordMarketForge(market, recipe) {
  const base = sanitizeMarketState(market);
  if (!recipe) return base;
  if (recipe.kind === 'shield') {
    return { ...base, shieldTier: Math.max(base.shieldTier, recipe.tier | 0) };
  }
  const forged = { ...(base.forged || {}) };
  forged[recipe.id] = (forged[recipe.id] || 0) + 1;
  return { ...base, forged };
}

export function loadMarket() {
  try {
    if (typeof localStorage === 'undefined') return createMarket();
    const raw = localStorage.getItem(MARKET_KEY);
    if (!raw) return createMarket();
    return sanitizeMarketState(JSON.parse(raw));
  } catch {
    return createMarket();
  }
}

export function saveMarket(m) {
  try {
    if (typeof localStorage === 'undefined') return;
    const value = sanitizeMarketState(m);
    localStorage.setItem(MARKET_KEY, JSON.stringify(value));
  } catch {
    // storage unavailable — the market just won't persist
  }
}
