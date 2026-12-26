// app/api/gallery/download/[token]/route.js
// GET /api/gallery/download/<token>
// Verifies the signed, expiring download token and streams the artwork
// file as an attachment. This is the ONLY way to reach a downloadable
// file: the gallery UI never links to /textures/museum paths for
// downloading, and previews carry the watermark.

export const dynamic = 'force-dynamic';

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ITEMS } from '@/lib/museum';
import { textureById } from '@/lib/textures/catalog';
import { verifyDownloadToken } from '@/lib/gallery';
import { apiGuard } from '@/lib/api-guard';

const MIME = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
};

function downloadSecret() {
  return process.env.GALLERY_DOWNLOAD_SECRET || process.env.STRIPE_SECRET_KEY || '';
}

export const GET = apiGuard(async function GET(req, { params }) {
  const secret = downloadSecret();
  if (!secret) return new Response('Downloads are not configured yet.', { status: 503 });

  let token = '';
  try { token = decodeURIComponent(params?.token || ''); } catch { token = ''; }
  const verified = await verifyDownloadToken(token, secret);
  if (!verified) {
    return new Response('This download link is invalid or has expired. Redeem your download again from the gallery.', { status: 403 });
  }

  // Page 1 pieces and every catalog graphic (Merlin, Dec 26 2026).
  // The src always comes from the registers, never from the request.
  const hung = ITEMS.find((i) => i.id === verified.itemId);
  const graphic = hung ? null : textureById(verified.itemId);
  const item = hung || (graphic && graphic.file
    ? { id: graphic.id, title: graphic.name || graphic.id, src: graphic.file }
    : null);
  if (!item || typeof item.src !== 'string' || !/\.(jpe?g|png|webp|gif)$/i.test(item.src)) {
    return new Response('That artwork is not available.', { status: 404 });
  }

  const rel = item.src.replace(/^\/+/, '');
  // Containment: only image files inside public/ may be served.
  const root = join(process.cwd(), 'public');
  const filePath = join(root, rel);
  if (!filePath.startsWith(root + '/')) {
    return new Response('That artwork is not available.', { status: 404 });
  }

  let bytes;
  try {
    bytes = await readFile(filePath);
  } catch {
    return new Response('That artwork is not available.', { status: 404 });
  }

  const ext = (item.src.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0].toLowerCase();
  const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || item.id;
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${slug}${ext}"`,
      'Cache-Control': 'private, no-store',
      'Content-Length': String(bytes.length),
    },
  });
});
