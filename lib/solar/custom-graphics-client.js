// lib/solar/custom-graphics-client.js
// CUSTOM GRAPHICS — CLIENT HALF (Solar Suite Round 7).
//
// Upload dance (the Memory Vault pattern): ask the server for a
// signed upload URL, PUT the picture straight to private
// storage, then confirm — the server verifies the actual bytes
// (magic bytes vs declared type, 8 MB cap) before the graphic
// becomes usable. Every outcome is reported honestly: 'pending'
// (storage not set up on the server yet — the Round 7 migration
// has not run), 'signed-out', 'offline', or the server's plain
// refusal. Nothing here fakes success.
//
// A graphic is private to the owner's planet: it never enters
// the house catalog or any public list, and visitors who see it
// can report it (reportCustomGraphic — takedown first).

import {
  validateCustomGraphicUpload, CUSTOM_GRAPHIC_ACCEPT,
} from './custom-graphics.js';

export { CUSTOM_GRAPHIC_ACCEPT };

let cachedToken = null;

async function getToken() {
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data: { session } } = await supabase.auth.getSession();
    cachedToken = (session && session.access_token) || null;
    return cachedToken;
  } catch {
    cachedToken = null;
    return null;
  }
}

async function api(path, { method = 'GET', body = null, auth = false } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (auth) {
    if (!cachedToken) await getToken();
    if (!cachedToken) {
      return { status: 'signed-out', message: 'Sign in to use your own graphic.' };
    }
    headers.Authorization = `Bearer ${cachedToken}`;
  }
  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return { status: 'offline', message: 'Your graphic could not reach the server.' };
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (res.status === 401) cachedToken = null;
  if (data && data.pending) return { status: 'pending', message: data.message };
  if (!res.ok || !data || data.ok !== true) {
    return {
      status: 'error',
      message: (data && data.message) || 'That did not work — try again.',
      hidden: !!(data && data.hidden),
    };
  }
  return { status: 'ok', data };
}

/**
 * Upload one picture as the owner's own graphic.
 * Returns { status: 'ok', graphic } or an honest failure status
 * with a plain message.
 */
export async function uploadCustomGraphic(file) {
  if (!file) return { status: 'error', message: 'Pick a picture first.' };
  const declared = validateCustomGraphicUpload({
    contentType: file.type, sizeBytes: file.size,
  });
  if (!declared.ok) return { status: 'error', message: declared.message };

  const started = await api('/api/solar-custom-graphics', {
    method: 'POST',
    auth: true,
    body: {
      action: 'upload-url',
      contentType: file.type,
      sizeBytes: file.size,
      name: file.name || 'Your graphic',
    },
  });
  if (started.status !== 'ok') return started;

  const { graphic, uploadUrl } = started.data;
  let put;
  try {
    put = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': file.type },
      body: file,
    });
  } catch {
    return { status: 'offline', message: 'The picture could not reach storage.' };
  }
  if (!put.ok) {
    return { status: 'error', message: 'The picture did not land in storage — try again.' };
  }

  const confirmed = await api('/api/solar-custom-graphics', {
    method: 'POST',
    auth: true,
    body: { action: 'confirm', id: graphic.id },
  });
  if (confirmed.status !== 'ok') return confirmed;
  return { status: 'ok', graphic: confirmed.data.graphic };
}

/** The owner's own graphics (never a public list). */
export async function listMyCustomGraphics() {
  const result = await api('/api/solar-custom-graphics?mine=1', { auth: true });
  if (result.status !== 'ok') return result;
  return { status: 'ok', graphics: result.data.graphics || [] };
}

/** Delete one of the owner's own graphics for good. */
export async function deleteCustomGraphic(id) {
  const result = await api(`/api/solar-custom-graphics?id=${encodeURIComponent(id)}`, {
    method: 'DELETE', auth: true,
  });
  if (result.status !== 'ok') return result;
  return { status: 'ok', deleted: result.data.deleted };
}

/**
 * Report a graphic a visitor can see. Takedown first: the
 * graphic hides at once, the house reviews after.
 */
export async function reportCustomGraphic(id, reason = '') {
  const result = await api('/api/solar-custom-graphics', {
    method: 'POST',
    body: { action: 'report', id, reason },
  });
  if (result.status !== 'ok') return result;
  return { status: 'ok', message: result.data.message, graphicStatus: result.data.graphicStatus };
}
