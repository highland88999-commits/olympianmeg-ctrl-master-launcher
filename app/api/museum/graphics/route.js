// app/api/museum/graphics/route.js
// GET /api/museum/graphics?offset=0&limit=60&q=
//   -> { total, offset, limit, items: [{ id, title, src, width, height }] }
//
// Page 1 of the Museum (Merlin, Dec 26 2026): ALL of our graphics —
// the texture catalog (lib/textures/catalog.js, 4,296 entries) — hung
// past the pieces already there, expanding down as the visitor
// scrolls. The catalog is far too large to ship to the phone, so it is
// paged from the server. Entries whose file is not on disk (procedural
// pieces, a handful of missing files) are left out rather than hung as
// broken frames; the count returned is the honest hung count.
// Downloads ride the existing gallery credit law through
// POST /api/museum/art/redeem's sibling, /api/gallery/redeem.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { TEXTURE_DATABASE } from '@/lib/textures/catalog';
import { apiGuard } from '@/lib/api-guard';

let hungCache = null;

function hungGraphics() {
  if (hungCache) return hungCache;
  const seen = new Set();
  hungCache = TEXTURE_DATABASE.filter((e) => {
    if (!e || !e.id || !e.file || seen.has(e.id)) return false;
    if (!/\.(jpe?g|png|webp|gif)$/i.test(e.file)) return false;
    seen.add(e.id);
    return existsSync(join(process.cwd(), 'public', e.file.replace(/^\/+/, '')));
  }).map((e) => ({
    id: e.id,
    title: e.name || e.id,
    src: e.file,
    width: e.width || null,
    height: e.height || null,
  }));
  return hungCache;
}

export const GET = apiGuard(async function GET(req) {
  const url = new URL(req.url);
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
  const offset = Math.max(0, Math.floor(Number(url.searchParams.get('offset')) || 0));
  const limit = Math.min(120, Math.max(1, Math.floor(Number(url.searchParams.get('limit')) || 60)));
  const all = hungGraphics();
  const list = q
    ? all.filter((g) => `${g.title} ${g.id}`.toLowerCase().includes(q))
    : all;
  return NextResponse.json({
    total: list.length,
    catalogTotal: TEXTURE_DATABASE.length,
    offset,
    limit,
    items: list.slice(offset, offset + limit),
  });
});
