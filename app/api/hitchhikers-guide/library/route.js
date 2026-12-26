// /api/hitchhikers-guide/library — photocopier library (Merlin,
// Dec 25 2026: library shareable to friends/Agora/Alexandria, SKU
// per copy, SQL inventory, black hole spits one out per
// transaction and notifies the seller; 8 tomatoes to Agora).
//
//   GET  ?destination=agora|alexandria|friends|mine
//        -> listings the caller may see (public shelves need no
//           sign-in; mine/friends do)
//   POST { title, kind, quantity, price_gold, destinations, ... }
//        -> stock the hole: item + quantity SKU copies; shared to
//           Agora also posts the announcement there
//   PATCH { item_id, action:'buy'|'gift', idempotency_key }
//        -> the hole spits one copy out (atomic RPC), gold settles
//           buyer->seller through the ledger, seller + buyer are
//           notified through the notifications ledger
//
// Backed by supabase/photocopier-library.sql — STAGED, NOT RUN
// (SQL gate). Until Merlin green-lights it, every route answers
// honest offline; the Guide says the library is not connected
// yet. Nothing is faked, no inventory is invented client-side.
//
// Gold: seller picks the price. Buyer debit + seller credit ride
// the existing gold_apply ledger with transaction-tied idempotency
// keys; if settlement fails the copy returns to the hole
// (photocopier_return_copy) so nobody pays for nothing and nobody
// gets a copy unpaid. Platform $1/transaction fee is NOT taken
// here yet — how it applies to gold-priced library sales is
// Merlin's call, flagged, never invented.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { debitGold, creditGold } from '@/lib/economy/ledger';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { listMyFriendships, counterpartId, getDisplayProfile } from '@/lib/friends';
import {
  validateStock, baseSku, copySkus, agoraPostFor, spitOutNotice,
  listingVisibleTo, publicListing, DESTINATIONS,
} from '@/lib/photocopier/library';

function tableMissing(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return code === '42P01' || code === 'PGRST205' || code === 'PGRST202'
    || /relation .* does not exist|function .* does not exist/i.test(msg);
}

function offline() {
  return NextResponse.json(
    { ok: false, offline: true, error: 'The photocopier library is not connected yet — its SQL is staged and waiting on Merlin.' },
    { status: 503 },
  );
}

async function friendIds(admin, userId) {
  try {
    const rows = await listMyFriendships(admin, userId);
    return new Set(rows.filter((r) => r.status === 'accepted').map((r) => counterpartId(r, userId)));
  } catch {
    return new Set();
  }
}

async function notify(admin, recipientId, actorId, title, body, meta) {
  await admin.from('notifications').insert({
    recipient_id: recipientId, type: 'system', title, body, actor_id: actorId, meta,
  }).then(() => null, () => null);
}

export const GET = noCache(apiGuard(async function GET(req) {
  const url = new URL(req.url);
  const destination = url.searchParams.get('destination') || 'agora';
  const admin = await getServiceClient();
  if (!admin) return offline();

  let viewerId = null;
  if (destination === 'mine' || destination === 'friends') {
    const auth = await getUserFromRequest(req);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    viewerId = auth.user.id;
  } else {
    const auth = await getUserFromRequest(req).catch(() => null);
    viewerId = auth && !auth.error ? auth.user.id : null;
  }

  let query = admin.from('photocopier_items').select('*')
    .order('created_at', { ascending: false }).limit(60);
  if (destination === 'mine') query = query.eq('owner_id', viewerId);
  else if (DESTINATIONS.includes(destination)) query = query.contains('destinations', [destination]);
  const { data, error } = await query;
  if (error) return tableMissing(error) ? offline()
    : NextResponse.json({ error: 'Could not load the library.' }, { status: 500 });

  let friends = new Set();
  if (viewerId && destination !== 'mine') friends = await friendIds(admin, viewerId);
  const listings = (data || [])
    .filter((item) => destination === 'mine'
      || listingVisibleTo(item, { viewerId, isFriend: friends.has(item.owner_id) }))
    .map(publicListing);
  return NextResponse.json({ ok: true, listings });
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const v = validateStock(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const admin = await getServiceClient();
  if (!admin) return offline();

  const stamp = (v.value.sha256 || `${auth.user.id}${Date.now()}`).replace(/-/g, '');
  const sku = baseSku(v.value.title, stamp);
  const { data: item, error } = await admin.from('photocopier_items').insert({
    owner_id: auth.user.id,
    sku,
    title: v.value.title,
    description: v.value.description,
    kind: v.value.kind,
    asset_kind: v.value.asset_kind,
    original_name: v.value.original_name,
    sha256: v.value.sha256,
    quantity_total: v.value.quantity,
    quantity_available: v.value.quantity,
    price_gold: v.value.price_gold,
    destinations: v.value.destinations,
  }).select('*').single();
  if (error) return tableMissing(error) ? offline()
    : NextResponse.json({ error: 'The hole would not take that stock. Try again.' }, { status: 500 });

  // Print the copies into the hole, each with its own SKU.
  const copies = copySkus(sku, v.value.quantity).map((copySkuValue, i) => ({
    item_id: item.id, sku: copySkuValue, serial: i + 1,
  }));
  const { error: copyErr } = await admin.from('photocopier_copies').insert(copies);
  if (copyErr) {
    await admin.from('photocopier_items').delete().eq('id', item.id).then(() => null, () => null);
    return NextResponse.json({ error: 'The copies would not print. Nothing was stocked.' }, { status: 500 });
  }

  // Shared to Agora: announce it in the town square, pointing
  // buyers at the shelf where the hole spits copies out.
  let agoraPostId = null;
  if (v.value.destinations.includes('agora')) {
    const post = agoraPostFor(item);
    const { data: postRow } = await admin.from('agora_posts').insert({
      user_id: auth.user.id, title: post.title, body: post.body, category: post.category,
    }).select('id').single().then((r) => r, () => ({ data: null }));
    if (postRow?.id) {
      agoraPostId = postRow.id;
      await admin.from('photocopier_items').update({ agora_post_id: agoraPostId })
        .eq('id', item.id).then(() => null, () => null);
    }
  }

  return NextResponse.json({
    ok: true,
    listing: publicListing({ ...item, agora_post_id: agoraPostId }),
    copy_skus: copies.map((c) => c.sku),
    agora_post_id: agoraPostId,
    message: `The hole holds ${v.value.quantity} × ${v.value.title} (${sku}-001…), shared to ${v.value.destinations.join(', ') || 'your private library'}.`,
  });
}));

export const PATCH = noCache(apiGuard(async function PATCH(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => ({}));
  const itemId = String(body.item_id || '');
  const action = body.action === 'gift' ? 'gift' : 'buy';
  const idem = String(body.idempotency_key || '').slice(0, 120)
    || `spit-${itemId}-${auth.user.id}-${Date.now()}`;
  if (!itemId) return NextResponse.json({ error: 'Pick a listing first.' }, { status: 400 });
  const admin = await getServiceClient();
  if (!admin) return offline();

  const { data: item, error: itemErr } = await admin
    .from('photocopier_items').select('*').eq('id', itemId).maybeSingle();
  if (itemErr) return tableMissing(itemErr) ? offline()
    : NextResponse.json({ error: 'Could not load that listing.' }, { status: 500 });
  if (!item) return NextResponse.json({ error: 'That listing is gone.' }, { status: 404 });

  const friends = await friendIds(admin, auth.user.id);
  if (!listingVisibleTo(item, { viewerId: auth.user.id, isFriend: friends.has(item.owner_id) })) {
    return NextResponse.json({ error: 'That listing is not shared with you.' }, { status: 403 });
  }

  // The spit itself: atomic, one copy, never past zero.
  const { data: spitRows, error: spitErr } = await admin.rpc('photocopier_spit_out', {
    p_item_id: itemId, p_buyer_id: auth.user.id,
    p_kind: action === 'gift' ? 'gift' : 'purchase', p_idempotency_key: idem,
  });
  if (spitErr) {
    if (tableMissing(spitErr)) return offline();
    if (/own stock/i.test(spitErr.message || '')) {
      return NextResponse.json({ error: 'The hole will not spit your own stock back at you.' }, { status: 400 });
    }
    return NextResponse.json({ error: 'The hole hiccuped. Try again.' }, { status: 500 });
  }
  const spit = Array.isArray(spitRows) ? spitRows[0] : spitRows;
  if (!spit || spit.sold_out) {
    return NextResponse.json({ ok: false, sold_out: true, error: `Sold out — the hole already spit out every ${item.title}.` }, { status: 409 });
  }

  // Settle gold buyer -> seller (free/gift copies skip the ledger).
  // Any failure returns the copy to the hole.
  const price = action === 'gift' ? 0 : (spit.price_gold || 0);
  if (price > 0 && !spit.was_duplicate) {
    try {
      await debitGold({
        userId: auth.user.id, amountGold: price, reason: 'photocopier_purchase',
        idemKey: `${idem}:debit`, meta: { item_id: itemId, copy_sku: spit.copy_sku },
      }, admin);
      await creditGold({
        userId: spit.seller_id, amountGold: price, reason: 'photocopier_sale',
        idemKey: `${idem}:credit`, meta: { item_id: itemId, copy_sku: spit.copy_sku },
      }, admin);
    } catch (e) {
      await admin.rpc('photocopier_return_copy', { p_idempotency_key: idem })
        .then(() => null, () => null);
      return NextResponse.json(
        { error: e?.message || 'Gold settlement failed — the copy went back into the hole.' },
        { status: e?.status || 502 },
      );
    }
  }

  if (!spit.was_duplicate) {
    const buyerProfile = await getDisplayProfile(admin, auth.user.id).catch(() => null);
    const buyerName = buyerProfile?.display_name || buyerProfile?.username || 'A buyer';
    const notice = spitOutNotice({
      item, copy: { sku: spit.copy_sku }, remaining: spit.remaining, buyerName,
    });
    await notify(admin, spit.seller_id, auth.user.id, notice.seller.title, notice.seller.body,
      { kind: 'photocopier_spit_out', item_id: itemId, copy_sku: spit.copy_sku, remaining: spit.remaining });
    await notify(admin, auth.user.id, spit.seller_id, notice.buyer.title, notice.buyer.body,
      { kind: 'photocopier_receipt', item_id: itemId, copy_sku: spit.copy_sku });
  }

  return NextResponse.json({
    ok: true,
    copy_sku: spit.copy_sku,
    remaining: spit.remaining,
    price_gold: price,
    message: `The black hole spit out ${spit.copy_sku}. ${spit.remaining} left in the hole. The seller has been notified.`,
  });
}));
