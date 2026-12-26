// photocopier-package.js — collect/send/gift law for the Hitchhiker's
// Guide digital photocopier (Merlin, Dec 25 2026: "Make 3d model of
// the Mona Lisa... allow glb file uploads. It prints out multiple
// copies of it... you hit a collect button (you collect all your
// copies in a zip? For marketing purposes, record and download? ...
// A text box that allows you to input how many copies to distribute?
// Collect at the end? ... Images, videos, a send to function? ...
// put in destination address, for gifting friends you could attach
// value to objects sent within the ecosystem or externally for
// redemption? You could share external resources externally through
// this internal tool?").
//
// Built here, device-side: classify an uploaded original (GLB model,
// image, video), plan a collect zip of actual duplicate files under an
// honest size cap, parse a send-to destination (email, @friend, or
// external https address), and stamp a package manifest — including a
// declared gift value. NO gold moves in this module: wallet-to-wallet
// transfer does not exist yet and Wallet Lock Law forbids inventing
// it, so the manifest says "declared, not transferred" in plain words.
// External sending rides the user's own share sheet / mail app; the
// page never posts files to an arbitrary external server.
// Pure logic: no DOM, no network. Numbers derived, Merlin to ratify.

export const MAX_COPIES = 42; // 42, obviously
export const MAX_ORIGINAL_BYTES = 50 * 1024 * 1024;
export const MAX_PACKAGE_BYTES = 96 * 1024 * 1024;
export const MAX_RECORD_SECONDS = 30;

const KIND_BY_EXT = {
  glb: 'model',
  gltf: 'model',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image',
  webp: 'image', avif: 'image', svg: 'image',
  mp4: 'video', mov: 'video', webm: 'video', m4v: 'video',
};

export function extensionOf(name) {
  const m = String(name || '').toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  return m ? m[1] : '';
}

// Classify an uploaded original. Returns { ok, kind, ext, error } —
// error is plain English for the readout, never a silent refusal.
export function classifyUpload({ name = '', type = '', size = 0 } = {}) {
  const ext = extensionOf(name);
  let kind = KIND_BY_EXT[ext] || null;
  if (!kind && type.startsWith('image/')) kind = 'image';
  if (!kind && type.startsWith('video/')) kind = 'video';
  if (!kind && (type === 'model/gltf-binary' || type === 'model/gltf+json')) kind = 'model';
  if (!kind) {
    return { ok: false, kind: null, ext, error: 'That file is not a GLB model, image, or video.' };
  }
  if (!(size > 0)) return { ok: false, kind, ext, error: 'That file is empty.' };
  if (size > MAX_ORIGINAL_BYTES) {
    return { ok: false, kind, ext, error: `Originals cap at ${Math.round(MAX_ORIGINAL_BYTES / 1048576)} MB on this machine.` };
  }
  return { ok: true, kind, ext: ext || (kind === 'model' ? 'glb' : kind === 'image' ? 'png' : 'mp4'), error: null };
}

export function clampCopyCount(raw) {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_COPIES, Math.max(1, n));
}

export function safeBaseName(name) {
  const base = String(name || 'original').replace(/\.[a-z0-9]{1,8}$/i, '');
  const safe = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return safe || 'original';
}

export function copyFileName(name, ext, index, count) {
  const width = String(Math.max(count, 1)).length;
  const num = String(index + 1).padStart(Math.max(2, width), '0');
  return `${safeBaseName(name)}-copy-${num}.${ext}`;
}

// Plan a collect zip: actual duplicate files, honest size law. If the
// requested count would overflow the package cap, refuse and name the
// most copies that fit — never a silent short zip.
export function packagePlan({ size = 0, count = 1 } = {}) {
  const copies = clampCopyCount(count);
  const maxBySize = size > 0 ? Math.floor(MAX_PACKAGE_BYTES / size) : MAX_COPIES;
  const totalBytes = size * copies;
  if (maxBySize < 1) {
    return { ok: false, copies, maxBySize: 0, totalBytes, error: 'One copy alone is bigger than the collect cap.' };
  }
  if (copies > maxBySize) {
    return {
      ok: false, copies, maxBySize, totalBytes,
      error: `${copies} copies would be ${Math.round(totalBytes / 1048576)} MB — collect caps at ${Math.round(MAX_PACKAGE_BYTES / 1048576)} MB, so at most ${maxBySize} fit. Lower the count.`,
    };
  }
  return { ok: true, copies, maxBySize, totalBytes, error: null };
}

// Parse a send-to destination: email address, Olympus @friend (or bare
// username), or external https address. Empty is fine (collect only).
export function parseDestination(raw) {
  const value = String(raw || '').trim();
  if (!value) return { ok: true, kind: 'none', value: '' };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return { ok: true, kind: 'email', value };
  if (/^https:\/\/[^\s]+$/i.test(value)) return { ok: true, kind: 'url', value };
  const friend = value.replace(/^@/, '');
  if (/^[a-zA-Z0-9_.-]{2,32}$/.test(friend)) return { ok: true, kind: 'friend', value: friend };
  return { ok: false, kind: 'invalid', value, error: 'Destination must be an email, an @friend, or an https:// address.' };
}

// Declared gift value in gold. Declared only — see header.
export function validateGiftGold(raw) {
  if (raw === '' || raw === null || raw === undefined) return { ok: true, gold: 0 };
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 0 || n > 1000000) {
    return { ok: false, gold: 0, error: 'Gift value must be a whole number of gold, 0 or more.' };
  }
  return { ok: true, gold: n };
}

// How a send actually travels from the device. Share sheet with the
// zip attached is first choice everywhere it exists; email without it
// gets a pre-addressed draft plus the downloaded zip to attach;
// @friend/external address gets download + manifest to paste. Internal
// account delivery and external redemption are later phases (SQL +
// money gates), never faked here.
export function sendPlan(destination, canShareFiles) {
  if (!destination || destination.kind === 'none') return { method: 'collect-only' };
  if (canShareFiles) return { method: 'share-files', to: destination.value, kind: destination.kind };
  if (destination.kind === 'email') return { method: 'mailto-plus-zip', to: destination.value, kind: 'email' };
  return { method: 'download-plus-manifest', to: destination.value, kind: destination.kind };
}

export function buildPackageManifest({
  originalName, kind, ext, size, sha256, copies, modeId, generation,
  destination, giftGold, showcase, at,
} = {}) {
  const count = clampCopyCount(copies);
  return {
    kind: 'olympus-photocopier-package',
    version: 2,
    program: '/hitchhikers-guide',
    original: {
      name: originalName || 'original',
      assetKind: kind || null,
      extension: ext || null,
      bytes: size || 0,
      sha256: sha256 || null,
    },
    copies: Array.from({ length: count }, (_, i) => copyFileName(originalName, ext || 'bin', i, count)),
    copyCount: count,
    mode: modeId || 'faithful',
    generation: generation || null,
    destination: destination && destination.kind !== 'none'
      ? { kind: destination.kind, value: destination.value }
      : null,
    gift: giftGold > 0
      ? {
          gold: giftGold,
          status: 'declared-not-transferred',
          note: 'Value declared by the sender on this package. No gold has moved; redemption opens when the Olympus wallet gift system is switched on.',
        }
      : null,
    showcase: showcase || null,
    provenance: 'copies of one original; the original is not among them; sha256 fingerprints the original',
    at: at || null,
  };
}

export function packageReadme(manifest) {
  const lines = [
    'Olympus Photocopier package',
    `Original: ${manifest.original.name} (${manifest.original.assetKind || 'file'})`,
    `Copies inside: ${manifest.copyCount} (${manifest.mode} mode)`,
  ];
  if (manifest.original.sha256) lines.push(`Original SHA-256: ${manifest.original.sha256}`);
  if (manifest.destination) lines.push(`For: ${manifest.destination.value}`);
  if (manifest.gift) {
    lines.push(`Gift declared: ${manifest.gift.gold} gold — ${manifest.gift.note}`);
  }
  if (manifest.showcase) lines.push(`Showcase clip: ${manifest.showcase}`);
  lines.push('Printed at olympusverse.com/hitchhikers-guide');
  return lines.join('\n') + '\n';
}

// Showcase recording law (same shape as Infinity Drive): mp4 first so
// iPhone clips play everywhere, webm elsewhere.
export function pickRecordMime(isSupported) {
  const candidates = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  for (const c of candidates) {
    try { if (isSupported(c)) return c; } catch { /* keep looking */ }
  }
  return '';
}

export function showcaseFileName(date, mime) {
  const ext = String(mime || '').includes('mp4') ? 'mp4' : 'webm';
  const stamp = date.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `photocopier-showcase-${stamp}.${ext}`;
}
