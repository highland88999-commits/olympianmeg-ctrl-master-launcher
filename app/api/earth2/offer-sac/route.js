// app/api/earth2/offer-sac/route.js
// POST /api/earth2/offer-sac — offer one blood sac to Dracula and
// take the gift he chooses. The roll happens HERE, on the server —
// the client never sends amounts, so a gift cannot be forged in
// transit. The gift is applied to the backpack record (the same
// pure engine the client used, lib/earth2/blood-sacs.js via
// offerSacInRecord), the record is saved through
// merge_account_preferences, and a gold gift is credited to the
// real gold balance through the gold ledger — it used to land only
// on the backpack's field tally, a preview counter the panel
// displayed as dollars while the balance never moved.
//
// Aether stays in the parallel tally by design (lib/earth2/
// blood-sacs.js): Earth 2 shards must not pour into Earth 1's
// finite aether. Gift gold carries no cap group — it is a gameplay
// reward for a sac earned in the world, not time-based engagement
// gold. The offerId the client sends is the idempotency key for
// the gold credit, so a retried offer can never pay twice.
//
// The backpack record is client-authored by design (the whole
// backpack system trusts the client record and syncs it through
// /api/ui-state); the server re-sanitizes it before applying the
// offer. When the Earth 2 tables are not ready the route answers
// setupRequired and the client falls back to the local roll.

import { NextResponse } from 'next/server';
import { verifyEarth2AccessSession } from '@/lib/earth2/access';
import { getServiceClient } from '@/lib/economy/supabase';
import { creditGold } from '@/lib/economy/ledger';
import { rollGift } from '@/lib/earth2/gifts';
import { sanitizeBackpackRecord } from '@/lib/backpack/backpack';
import { offerSacInRecord } from '@/lib/backpack/earth2-bridge';

export const dynamic = 'force-dynamic';

async function requireEarth2Access(req) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { user } = await verifyEarth2AccessSession(token).catch(() => ({ user: null }));
  return user;
}

function notFound() {
  return NextResponse.json({ error: 'Not found.' }, { status: 404 });
}

function isMissingTable(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '');
  return code === '42P01' || code === 'PGRST205' || /does not exist|schema cache/i.test(msg);
}

export async function POST(req) {
  const user = await requireEarth2Access(req);
  if (!user) return notFound();
  try {
    const db = await getServiceClient();
    if (!db) return NextResponse.json({ ok: false, setupRequired: true });

    let body = {};
    try { body = await req.json(); } catch { body = {}; }
    const offerId = typeof body.offerId === 'string' && body.offerId.trim()
      ? body.offerId.trim().slice(0, 120)
      : `offer-${Date.now()}`;
    const record = sanitizeBackpackRecord(body.record ?? null);

    // The Count chooses — server-side, never from the client.
    const gift = rollGift();
    const res = offerSacInRecord(record, gift, Date.now());
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: 'You hold no blood sacs — shoot a full mosquito first.' },
        { status: 409 }
      );
    }

    const { data: merged, error: mergeErr } = await db.rpc('merge_account_preferences', {
      p_user_id: user.id,
      p_patch: { backpack: res.record },
    });
    if (mergeErr) {
      if (isMissingTable(mergeErr)) return NextResponse.json({ ok: false, setupRequired: true });
      throw mergeErr;
    }
    const savedRecord = sanitizeBackpackRecord(
      merged && merged.backpack ? merged.backpack : res.record
    );

    let balanceAfter = null;
    if (gift.gold > 0) {
      try {
        const credit = await creditGold(
          {
            userId: user.id,
            amountGold: gift.gold,
            reason: 'earth2-dracula-gift',
            idemKey: `earth2-dracula-gift:${user.id}:${offerId}`,
            meta: { source: 'dracula-gift', giftId: gift.id },
          },
          db
        );
        balanceAfter = credit.balanceAfter;
      } catch (e) {
        if (isMissingTable(e.cause || e)) {
          return NextResponse.json({ ok: false, setupRequired: true });
        }
        throw e;
      }
      // Receipt in the Earth 2 ledger, best-effort: the gift and
      // the balance are already settled above; a failed receipt
      // row must not un-give the gift.
      try {
        await db.from('earth2_ledger').insert({
          user_id: user.id,
          kind: 'gift',
          parcel_id: null,
          amount_gold: gift.gold,
          counterparty: 'dracula-gift',
        });
      } catch { /* receipt only */ }
    }

    return NextResponse.json({
      ok: true,
      gift: {
        id: gift.id,
        label: gift.label,
        kind: gift.kind,
        rarity: gift.rarity,
        gold: gift.gold,
        aether: gift.aether,
        weapon: gift.weapon,
      },
      record: savedRecord,
      gold: balanceAfter,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'The Count did not answer.' }, { status: 500 });
  }
}
