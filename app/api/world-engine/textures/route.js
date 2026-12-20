// World Builder wrap search — the 4,040-entry texture catalog stays
// server-side; the picker asks for one slot + query at a time and gets
// thumbnails back. Read-only, no auth (catalog paths are public files).
import { TEXTURE_DATABASE } from '@/lib/textures/catalog';
import { searchTextures, WRAP_SLOTS } from '@/lib/world-engine/graphics';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const url = new URL(request.url);
  const slot = WRAP_SLOTS.includes(url.searchParams.get('slot'))
    ? url.searchParams.get('slot')
    : 'terrain';
  const query = (url.searchParams.get('q') || '').slice(0, 80);
  const limit = Number(url.searchParams.get('limit')) || 48;
  const results = searchTextures(TEXTURE_DATABASE, { slot, query, limit });
  return Response.json({ ok: true, slot, query, total: TEXTURE_DATABASE.length, results });
}
