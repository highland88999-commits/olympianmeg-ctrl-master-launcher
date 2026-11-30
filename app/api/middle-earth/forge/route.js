/*
 * MIDDLE-EARTH — THE SHIRE MARKET FORGE (Merlin, Nov 30).
 *
 * POST /api/middle-earth/forge
 *   { recipeId, idemKey, shieldTier }
 * Trade hunt collections + gold for crafted gear at the Shire
 * market: forged weapons (shelved in the server backpack) and
 * shield steps (tier returned; the tier itself lives in the
 * device-local market record — localStorage, the campaign
 * pattern — so no new table).
 *
 * Gold moves ONLY here, through the ledger (debitGold,
 * idempotent idemKey). Loot is removed from the server backpack
 * record in the same call. Nothing is saved until the gold debit
 * succeeds, so a short balance leaves the pack untouched; a
 * retried forge (same idemKey) is answered from forgeKeys and
 * never mints twice. Signed-in users only — guests get 401 and
 * the market says so in plain words.
 */

import { NextResponse } from 'next/server';
import { getServiceClient } from '../../../../lib/economy/supabase.js';
import { getUserFromRequest } from '../../../../lib/economy/auth.js';
import { apiGuard } from '../../../../lib/api-guard.js';
import { noCache } from '../../../../lib/no-cache.js';
import { debitGold, getBalance, InsufficientGoldError } from '../../../../lib/economy/ledger.js';
import { emptyBackpackRecord, sanitizeBackpackRecord } from '../../../../lib/backpack/backpack.js';
import {
  applyMarketForgeToRecord,
  applyShieldMaterialsToRecord,
  marketAffordability,
  recipeById,
} from '../../../middle-earth/market.js';

const FORGE_GOLD_IDEM_PREFIX = 'gold:spend:middle-earth-forge:';

export const POST = apiGuard(async (req) => {
  let body;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const recipeId = body && typeof body.recipeId === 'string' ? body.recipeId : '';
  const idemKey = body && typeof body.idemKey === 'string' ? body.idemKey.trim() : '';
  const clientTier = body && Number.isFinite(body.shieldTier) ? body.shieldTier | 0 : 0;
  if (!recipeId || !idemKey) {
    return NextResponse.json({ error: 'The forge needs a recipe and a receipt. Try again.' }, { status: 400 });
  }
  const recipe = recipeById(recipeId);
  if (!recipe) {
    return NextResponse.json({ error: 'That recipe is not on the Shire market’s shelf.' }, { status: 400 });
  }

  const { user } = await getUserFromRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Sign in to forge — gold lives on your account.' }, { status: 401 });
  }
  const userId = user.id;

  const client = await getServiceClient();
  const { data: state, error: stateErr } = await client
    .from('account_state')
    .select('preferences')
    .eq('user_id', userId)
    .maybeSingle();
  if (stateErr) throw stateErr;
  const record = sanitizeBackpackRecord(
    state && state.preferences && state.preferences.backpack
      ? state.preferences.backpack
      : emptyBackpackRecord()
  );

  // Retried forge (same receipt): answer from the record, never
  // mint twice, never debit twice — the ledger dedupes its side
  // too, but we never get there.
  if (Array.isArray(record.forgeKeys) && record.forgeKeys.includes(idemKey)) {
    return NextResponse.json(
      { ok: true, duplicate: true, backpack: record },
      { status: 200, headers: noCache() }
    );
  }

  const balance = await getBalance(userId, client);
  const afford = marketAffordability(
    record, balance, recipe,
    recipe.kind === 'shield' ? { shieldTier: clientTier } : null
  );
  if (!afford.ok) {
    return NextResponse.json(
      { error: 'You are short for that forge.', missing: afford.missing, backpack: record },
      { status: 409 }
    );
  }

  // Materials first, in memory only: if the apply cannot run,
  // nothing is spent. Then gold (the atomic guard), then save.
  // If the save throws after the debit, a retry with the same
  // receipt debits nothing (ledger dedupe) and mints once.
  let next;
  let shieldTier = null;
  if (recipe.kind === 'weapon') {
    const applied = applyMarketForgeToRecord(record, recipe, idemKey);
    if (!applied.ok) {
      return NextResponse.json(
        { error: 'You are short for that forge.', missing: applied.missing, backpack: record },
        { status: 409 }
      );
    }
    next = applied.record;
  } else {
    const applied = applyShieldMaterialsToRecord(record, recipe, idemKey);
    if (!applied.ok) {
      return NextResponse.json(
        { error: 'You are short for that forge.', missing: applied.missing, backpack: record },
        { status: 409 }
      );
    }
    next = applied.record;
    shieldTier = recipe.tier;
  }

  const goldIdemKey = `${FORGE_GOLD_IDEM_PREFIX}${recipeId}:${idemKey}`;
  let goldAfter = balance;
  if (recipe.cost.gold > 0) {
    try {
      const debited = await debitGold(
        {
          userId,
          amountGold: recipe.cost.gold,
          reason: 'middle-earth-forge',
          idemKey: goldIdemKey,
          meta: { recipeId, source: 'shire-market' },
        },
        client
      );
      goldAfter = debited.balanceAfter;
    } catch (e) {
      if (e instanceof InsufficientGoldError) {
        return NextResponse.json(
          { error: 'You are short on gold for that forge.', missing: [{ item: 'gold', need: recipe.cost.gold, held: balance }], backpack: record },
          { status: 409 }
        );
      }
      throw e;
    }
  }

  const { data: merged, error: mergeErr } = await client.rpc('merge_account_preferences', {
    p_user_id: userId,
    p_patch: { backpack: next },
  });
  if (mergeErr) throw mergeErr;
  const savedRecord = sanitizeBackpackRecord(
    merged && merged.backpack ? merged.backpack : next
  );

  return NextResponse.json(
    {
      ok: true,
      recipeId,
      shieldTier,
      goldBalance: goldAfter,
      backpack: savedRecord,
    },
    { status: 200, headers: noCache() }
  );
});
