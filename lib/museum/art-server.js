// lib/museum/art-server.js — Museum art market, server half (Merlin,
// Dec 26 2026). Server-only: never import from client components.
//
// The law lives in lib/museum/art-market.js. This module owns the
// database shape: honest offline detection while
// supabase/museum-art-market.sql waits on Merlin's SQL green light,
// public piece shapes with signed preview URLs, and sale settlement
// into the wallet ledger (artist share locked to their account like
// every other program's earnings — Wallet Lock Law).

import { sharePath, nonAiSplit, ARTIST_CENTS_PER_DOWNLOAD } from './art-market.js';
import { creditWallet, debitWallet } from '../wallet/ledger.js';
import { recordLedgerOrThrow } from '../ledger/write.js';

export const ART_BUCKET = 'museum-art';
export const PREVIEW_TTL_SECONDS = 60 * 60; // signed preview, 1 hour
export const DOWNLOAD_TTL_SECONDS = 15 * 60; // signed download, 15 minutes
export const ART_PROGRAM = 'museum-art';

// The tables/bucket do not exist until Merlin green-lights the SQL.
// That is an honest offline state, never an error to hide.
export function isArtOfflineError(err) {
  const msg = String(err?.message || err || '');
  return (
    err?.code === 'PGRST205' ||
    err?.code === '42P01' ||
    /museum_art_(pieces|sales)/i.test(msg) ||
    /bucket.*not found|not found.*bucket/i.test(msg)
  );
}

export const OFFLINE_MESSAGE =
  'The art market is not connected yet — its database step is waiting on Merlin.';

// Public shape of a piece: never the storage path, never the owner id
// beyond a short artist tag. Preview is a signed, expiring URL.
export async function publicPiece(admin, row) {
  let previewUrl = null;
  try {
    const { data, error } = await admin.storage
      .from(ART_BUCKET)
      .createSignedUrl(row.storage_path, PREVIEW_TTL_SECONDS);
    if (!error) previewUrl = data?.signedUrl || null;
  } catch { /* preview stays null; the tile says so */ }
  return {
    id: row.id,
    slug: row.slug,
    wing: row.wing,
    title: row.title,
    description: row.description || '',
    price_cents: row.price_cents,
    downloads: row.downloads || 0,
    artist: String(row.owner_id || '').slice(0, 8),
    previewUrl,
    sharePath: sharePath(row),
    created_at: row.created_at,
  };
}

export async function signedDownloadUrl(admin, row) {
  const ext = (row.storage_path.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0];
  const { data, error } = await admin.storage
    .from(ART_BUCKET)
    .createSignedUrl(row.storage_path, DOWNLOAD_TTL_SECONDS, {
      download: `${row.slug}${ext}`,
    });
  if (error) throw error;
  return data.signedUrl;
}

// Record a sale row exactly once. Returns { sale, duplicate }.
export async function recordSale(admin, sale) {
  const { data, error } = await admin
    .from('museum_art_sales')
    .insert(sale)
    .select()
    .single();
  if (error) {
    if (error.code === '23505') {
      const { data: existing } = await admin
        .from('museum_art_sales')
        .select()
        .eq('idempotency_key', sale.idempotency_key)
        .maybeSingle();
      return { sale: existing, duplicate: true };
    }
    throw error;
  }
  // Download count is display truth, best-effort beside the ledger.
  try {
    const { data: piece } = await admin
      .from('museum_art_pieces')
      .select('downloads')
      .eq('id', sale.piece_id)
      .maybeSingle();
    if (piece) {
      await admin
        .from('museum_art_pieces')
        .update({ downloads: (piece.downloads || 0) + 1 })
        .eq('id', sale.piece_id);
    }
  } catch { /* count only */ }
  return { sale: data, duplicate: false };
}

// Page 2 settlement: the artist's portion of the dollar for one credit
// download — 1 of the 10, $0.10 — credited to their wallet, locked to
// their account. Idempotent on the sale's key.
export async function settleCreditDownload(admin, { piece, buyerId, idempotencyKey }) {
  const { sale, duplicate } = await recordSale(admin, {
    piece_id: piece.id,
    seller_id: piece.owner_id,
    buyer_id: buyerId,
    kind: 'credit_download',
    gross_cents: ARTIST_CENTS_PER_DOWNLOAD,
    artist_cents: ARTIST_CENTS_PER_DOWNLOAD,
    olympus_cents: 0,
    platform_fee_cents: 0,
    idempotency_key: idempotencyKey,
  });
  // Wallet credit is reference-idempotent, so a retry after a
  // half-settled sale still pays the artist exactly once.
  if (piece.owner_id !== buyerId) {
    await creditWallet(admin, piece.owner_id, {
      program: ART_PROGRAM,
      amountCents: ARTIST_CENTS_PER_DOWNLOAD,
      reason: `Museum art download: ${piece.title} (1 of 10 in a $1 credit pack)`,
      reference: `museum-art:credit:${idempotencyKey}`,
    });
  }
  return { sale, duplicate };
}

// Page 3 settlement (from the Stripe webhook, money arrived): artist
// 97% to their wallet, Olympus 3%, NO $1 platform fee. Idempotent on
// the Stripe session id.
export async function settleNonAiSale(admin, { piece, buyerId, sessionId, grossCents, stripeFeeCents = 0, currency = 'cad' }) {
  const split = nonAiSplit(grossCents);
  const { sale, duplicate } = await recordSale(admin, {
    piece_id: piece.id,
    seller_id: piece.owner_id,
    buyer_id: buyerId,
    kind: 'nonai_sale',
    gross_cents: split.priceCents,
    artist_cents: split.artistCents,
    olympus_cents: split.olympusCents,
    platform_fee_cents: 0,
    stripe_session_id: sessionId,
    idempotency_key: `museum-nonai:${sessionId}`,
  });
  if (split.artistCents > 0 && piece.owner_id !== buyerId) {
    await creditWallet(admin, piece.owner_id, {
      program: ART_PROGRAM,
      amountCents: split.artistCents,
      reason: `Non-AI art sale: ${piece.title} (artist 97%, Olympus 3%, no platform fee)`,
      reference: `museum-art:nonai:${sessionId}`,
    });
  }
  await recordLedgerOrThrow(admin, {
    user_id: buyerId,
    surface: 'museum',
    kind: 'payment',
    gross_cents: split.priceCents,
    stripe_fee_cents: Math.max(0, Math.round(Number(stripeFeeCents) || 0)),
    platform_fee_cents: split.olympusCents,
    seller_net_cents: split.artistCents,
    currency: String(currency || 'cad').toLowerCase(),
    processor: 'stripe',
    processor_reference: sessionId,
    status: 'settled',
  });
  return { sale, duplicate, split };
}

// Page 3 refund clawback: the artist's 97% comes back out of their
// wallet proportionally to what was refunded. Idempotent on the
// Stripe event id.
export async function reverseNonAiSale(admin, { sessionId, eventId, refundedCents, chargeTotalCents }) {
  const { data: sale, error } = await admin
    .from('museum_art_sales')
    .select()
    .eq('stripe_session_id', sessionId)
    .eq('kind', 'nonai_sale')
    .maybeSingle();
  if (error) throw error;
  if (!sale) return { reversed: false, reason: 'no_sale' };
  const total = Math.max(0, Math.round(Number(chargeTotalCents) || 0));
  const refunded = Math.max(0, Math.round(Number(refundedCents) || 0));
  const clawback = total > 0
    ? Math.min(sale.artist_cents, Math.round((sale.artist_cents * refunded) / total))
    : sale.artist_cents;
  if (clawback <= 0) return { reversed: false, reason: 'nothing_to_claw' };
  const out = await debitWallet(admin, sale.seller_id, {
    program: ART_PROGRAM,
    amountCents: clawback,
    reason: 'Non-AI art sale refunded — artist share reversed',
    reference: `museum-art:nonai-refund:${eventId}`,
  });
  return { reversed: !out.duplicate, clawback_cents: clawback };
}
