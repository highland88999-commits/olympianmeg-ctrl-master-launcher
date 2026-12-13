// app/api/solar-custom-graphics/route.js — Solar Suite Round 7
// custom graphics (plan §6 moderation guard, §13 Round 7).
//
//   POST { action: 'upload-url', contentType, sizeBytes, name }
//        -> { graphic, uploadUrl }  (signed-in; declared type +
//           size validated, row reserved 'uploading', browser
//           PUTs the picture straight to private storage)
//   POST { action: 'confirm', id }
//        -> { graphic }  (owner; the landed bytes are verified
//           server-side — magic bytes must match the declared
//           type, 8 MB cap — before the graphic is 'ready' and
//           usable. A mismatch removes the object and the row.)
//   GET  ?mine=1  -> the signed-in owner's own graphics.
//   GET  ?id=<id> -> { url } short-lived signed URL, ONLY while
//           the graphic is 'ready'. Hidden/removed/uploading
//           answers 410 with no URL (takedown is real). Anyone
//           holding the id from visiting the owner's system may
//           read it; there is no public list, ever.
//   POST { action: 'report', id, reason? }
//        -> takedown first: a ready graphic hides at once, the
//           report is recorded, the house reviews after.
//   POST { action: 'review', id, decision: 'restore'|'remove' }
//        -> Merlin only (house review after a takedown).
//   DELETE ?id=<id> -> owner deletes their graphic for good.
//
// Stored in public.solar_custom_graphics + the private
// 'solar-custom-graphics' bucket (supabase/solar-custom-
// graphics.sql). Until that migration runs (or the service key
// is missing) every answer is an honest 503 pending state and
// the picker says so plainly — no fake success.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { isTableMissingError } from '@/lib/solar/sync';
import { requireOwner } from '@/lib/wallet/server';
import {
  CUSTOM_GRAPHIC_BUCKET, CUSTOM_GRAPHIC_URL_SECONDS,
  validateCustomGraphicUpload, verifyCustomGraphicBytes,
  customGraphicExt, isCustomGraphicId, canServeCustomGraphic,
  statusAfterReport, statusAfterReview, customGraphicToClient,
} from '@/lib/solar/custom-graphics';

const PENDING_MESSAGE =
  'Your own graphic storage is not set up on the server yet. '
  + 'Catalog wraps work as always; your own picture will work once it is.';

function pending() {
  return NextResponse.json(
    { ok: false, pending: true, message: PENDING_MESSAGE },
    { status: 503 },
  );
}

function fail(status, message, extra = {}) {
  return NextResponse.json({ ok: false, message, ...extra }, { status });
}

function isBucketMissing(error) {
  const text = String((error && error.message) || error || '').toLowerCase();
  return text.includes('bucket') && (text.includes('not found') || text.includes('does not exist'));
}

function storageFail(error) {
  if (isTableMissingError(error) || isBucketMissing(error)) return pending();
  return fail(502, 'Your graphic storage could not be reached.');
}

async function loadGraphic(admin, id) {
  const { data, error } = await admin
    .from('solar_custom_graphics').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export const GET = noCache(apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) return pending();
  const url = new URL(req.url);
  const id = url.searchParams.get('id');

  try {
    if (url.searchParams.get('mine')) {
      const auth = await getUserFromRequest(req);
      if (auth.error) return fail(auth.status || 401, auth.error);
      const { data, error } = await admin
        .from('solar_custom_graphics').select('*')
        .eq('owner_id', auth.user.id)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) return storageFail(error);
      return NextResponse.json({
        ok: true,
        graphics: (data || []).map(customGraphicToClient),
      });
    }

    if (id) {
      if (!isCustomGraphicId(id)) return fail(404, 'No such graphic.');
      const row = await loadGraphic(admin, id);
      if (!row) return fail(404, 'No such graphic.');
      if (!canServeCustomGraphic(row.status)) {
        // Takedown is real: a hidden graphic serves nothing.
        return fail(410, 'That graphic is hidden while the house reviews it.', { hidden: true });
      }
      const { data: signed, error } = await admin.storage
        .from(CUSTOM_GRAPHIC_BUCKET)
        .createSignedUrl(row.storage_path, CUSTOM_GRAPHIC_URL_SECONDS);
      if (error || !signed || !signed.signedUrl) return storageFail(error);
      return NextResponse.json({
        ok: true, url: signed.signedUrl, expiresIn: CUSTOM_GRAPHIC_URL_SECONDS,
      });
    }

    return fail(400, 'Ask for your graphics (?mine=1) or one graphic (?id=).');
  } catch (e) {
    return storageFail(e);
  }
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) return pending();
  let body;
  try { body = await req.json(); } catch { return fail(400, 'That request could not be read.'); }
  const action = body && body.action;

  try {
    if (action === 'upload-url') {
      const auth = await getUserFromRequest(req);
      if (auth.error) return fail(auth.status || 401, auth.error);
      const declared = validateCustomGraphicUpload({
        contentType: body.contentType, sizeBytes: body.sizeBytes,
      });
      if (!declared.ok) return fail(400, declared.message);
      const name = typeof body.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 90)
        : 'Your graphic';
      const graphicId = globalThis.crypto.randomUUID();
      const storagePath = `${auth.user.id}/${graphicId}.${customGraphicExt(body.contentType)}`;
      const { data: row, error: insertError } = await admin
        .from('solar_custom_graphics')
        .insert({
          id: graphicId,
          owner_id: auth.user.id,
          name,
          content_type: body.contentType,
          size_bytes: Math.floor(Number(body.sizeBytes)),
          storage_path: storagePath,
          status: 'uploading',
        })
        .select('*')
        .single();
      if (insertError) return storageFail(insertError);
      const { data: upload, error: uploadError } = await admin.storage
        .from(CUSTOM_GRAPHIC_BUCKET)
        .createSignedUploadUrl(storagePath, { upsert: false });
      if (uploadError || !upload || !upload.signedUrl) {
        await admin.from('solar_custom_graphics').delete().eq('id', graphicId);
        return storageFail(uploadError);
      }
      return NextResponse.json({
        ok: true,
        graphic: customGraphicToClient(row),
        uploadUrl: upload.signedUrl,
      });
    }

    if (action === 'confirm') {
      const auth = await getUserFromRequest(req);
      if (auth.error) return fail(auth.status || 401, auth.error);
      if (!isCustomGraphicId(body.id)) return fail(404, 'No such graphic.');
      const row = await loadGraphic(admin, body.id);
      if (!row) return fail(404, 'No such graphic.');
      if (row.owner_id !== auth.user.id) {
        return fail(403, 'Only the owner can confirm this graphic.');
      }
      if (row.status === 'ready') {
        return NextResponse.json({ ok: true, graphic: customGraphicToClient(row) });
      }
      if (row.status !== 'uploading') {
        return fail(410, 'That graphic is hidden while the house reviews it.', { hidden: true });
      }
      // The bytes themselves are the truth: download what landed
      // and check size + magic bytes against the declared type
      // before the graphic becomes usable anywhere.
      const { data: blob, error: downloadError } = await admin.storage
        .from(CUSTOM_GRAPHIC_BUCKET)
        .download(row.storage_path);
      if (downloadError || !blob) {
        return fail(409, 'The picture has not finished uploading yet.');
      }
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const verdict = verifyCustomGraphicBytes({
        declaredType: row.content_type,
        actualSizeBytes: bytes.length,
        headBytes: bytes.slice(0, 16),
      });
      if (!verdict.ok) {
        // Refused for good: object and row both go, nothing usable
        // is left behind.
        await admin.storage.from(CUSTOM_GRAPHIC_BUCKET).remove([row.storage_path]);
        await admin.from('solar_custom_graphics').delete().eq('id', row.id);
        return fail(400, verdict.message);
      }
      const { data: ready, error: updateError } = await admin
        .from('solar_custom_graphics')
        .update({ status: 'ready', size_bytes: bytes.length })
        .eq('id', row.id)
        .select('*')
        .single();
      if (updateError) return storageFail(updateError);
      return NextResponse.json({ ok: true, graphic: customGraphicToClient(ready) });
    }

    if (action === 'report') {
      if (!isCustomGraphicId(body.id)) return fail(404, 'No such graphic.');
      const row = await loadGraphic(admin, body.id);
      if (!row) return fail(404, 'No such graphic.');
      // Reporter account when signed in; anonymous reports count too.
      let reporterId = null;
      try {
        const auth = await getUserFromRequest(req);
        if (!auth.error) reporterId = auth.user.id;
      } catch { /* anonymous is fine */ }
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
      const { error: reportError } = await admin
        .from('solar_custom_graphic_reports')
        .insert({ graphic_id: row.id, reporter_id: reporterId, reason });
      if (reportError) return storageFail(reportError);
      // Takedown first, review after: hide at once. The owner
      // sees the hidden status on their graphic in the picker.
      const nextStatus = statusAfterReport(row.status);
      if (nextStatus !== row.status) {
        const { error: hideError } = await admin
          .from('solar_custom_graphics')
          .update({ status: nextStatus })
          .eq('id', row.id);
        if (hideError) return storageFail(hideError);
      }
      return NextResponse.json({
        ok: true,
        graphicStatus: nextStatus,
        message: nextStatus === 'hidden'
          ? 'Reported. The graphic is hidden now while the house reviews it.'
          : 'Reported. Thank you — the house will review it.',
      });
    }

    if (action === 'review') {
      // House review after a takedown: Merlin only.
      try {
        await requireOwner(req, admin);
      } catch (e) {
        return fail(e.status || 403, 'Only Merlin reviews a reported graphic.');
      }
      if (!isCustomGraphicId(body.id)) return fail(404, 'No such graphic.');
      const row = await loadGraphic(admin, body.id);
      if (!row) return fail(404, 'No such graphic.');
      const nextStatus = statusAfterReview(row.status, body.decision);
      if (!nextStatus) {
        return fail(400, 'Only a hidden graphic can be restored or removed in review.');
      }
      if (nextStatus === 'removed') {
        await admin.storage.from(CUSTOM_GRAPHIC_BUCKET).remove([row.storage_path]);
      }
      const { data: reviewed, error: reviewError } = await admin
        .from('solar_custom_graphics')
        .update({ status: nextStatus })
        .eq('id', row.id)
        .select('*')
        .single();
      if (reviewError) return storageFail(reviewError);
      return NextResponse.json({ ok: true, graphic: customGraphicToClient(reviewed) });
    }

    return fail(400, 'That action does not exist for your own graphic.');
  } catch (e) {
    return storageFail(e);
  }
}));

export const DELETE = noCache(apiGuard(async function DELETE(req) {
  const admin = await getServiceClient();
  if (!admin) return pending();
  const auth = await getUserFromRequest(req);
  if (auth.error) return fail(auth.status || 401, auth.error);
  const id = new URL(req.url).searchParams.get('id');
  if (!isCustomGraphicId(id)) return fail(404, 'No such graphic.');
  try {
    const row = await loadGraphic(admin, id);
    if (!row) return fail(404, 'No such graphic.');
    if (row.owner_id !== auth.user.id) {
      return fail(403, 'Only the owner can delete this graphic.');
    }
    await admin.storage.from(CUSTOM_GRAPHIC_BUCKET).remove([row.storage_path]);
    const { error } = await admin
      .from('solar_custom_graphics').delete().eq('id', id).eq('owner_id', auth.user.id);
    if (error) return storageFail(error);
    return NextResponse.json({ ok: true, deleted: id });
  } catch (e) {
    return storageFail(e);
  }
}));
