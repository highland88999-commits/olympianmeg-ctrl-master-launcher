// lib/trifold/news-direct.js — pure validation for Muse news directing.
// Devan's Muse directs HIS news program (TRIFOLD) through the connector;
// this module decides what a direction may contain. No I/O: the route
// does auth, scope, owner, and writes. Generation itself bills the
// editor's own AI provider key (lib/trifold/ai.js) — never Merlin's.

export const NEWS_OPS = ['create-edition', 'edit-edition', 'generate', 'publish'];

const EDITABLE = ['newspaper_name','newspaper_region','newspaper_url','og_stories',
  'negative_fiction','positive_fiction','week_number','page_count'];

function cleanPatch(src) {
  const patch = {};
  for (const k of EDITABLE) if (src[k] !== undefined) patch[k] = src[k];
  if (typeof patch.newspaper_name === 'string') patch.newspaper_name = patch.newspaper_name.slice(0,200);
  if (typeof patch.newspaper_region === 'string') patch.newspaper_region = patch.newspaper_region.slice(0,120);
  if (typeof patch.newspaper_url === 'string') patch.newspaper_url = patch.newspaper_url.slice(0,500);
  if (Array.isArray(patch.og_stories)) patch.og_stories = patch.og_stories.slice(0,20);
  if (typeof patch.negative_fiction === 'string') patch.negative_fiction = patch.negative_fiction.slice(0,20000);
  if (typeof patch.positive_fiction === 'string') patch.positive_fiction = patch.positive_fiction.slice(0,20000);
  if (patch.page_count !== undefined) {
    const n = parseInt(patch.page_count,10);
    patch.page_count = Number.isNaN(n) ? 3 : Math.min(40, Math.max(1,n));
  }
  return patch;
}

/** Validate one news direction. Returns {ok, op, editionId, patch, tone,
 *  needsConfirmation, summary} or {ok:false, error}. Publish is stated
 *  first and applies only with confirm:true (solar.direct precedent). */
export function validateNewsDirection(body = {}) {
  const op = String(body.op || '');
  if (!NEWS_OPS.includes(op)) return { ok:false, error:`op must be one of: ${NEWS_OPS.join(', ')}.` };
  const editionId = String(body.edition_id || '').trim();
  if (op !== 'create-edition' && !editionId) return { ok:false, error:'Choose an edition (edition_id).' };
  if (op === 'create-edition' || op === 'edit-edition') {
    const patch = cleanPatch(body.patch && typeof body.patch === 'object' ? body.patch : body);
    if (op === 'edit-edition' && !Object.keys(patch).length) return { ok:false, error:'Nothing editable in that direction.' };
    return { ok:true, op, editionId, patch };
  }
  if (op === 'generate') {
    const tone = String(body.tone || 'both');
    if (!['negative','positive','both'].includes(tone)) return { ok:false, error:'Bad tone.' };
    return { ok:true, op, editionId, tone };
  }
  // publish
  if (body.confirm !== true) {
    return { ok:true, op, editionId, needsConfirmation:true,
      summary:'Publishing makes this edition public with the next issue number. Re-send with confirm:true to publish.' };
  }
  return { ok:true, op, editionId };
}

/** The connector news gate: session account must BE the designated
 *  editor. Owner-env access (Merlin in studio) does not pass here. */
export function isNewsEditor(sessionUserId, editorUserId) {
  return Boolean(sessionUserId && editorUserId && String(sessionUserId) === String(editorUserId));
}
