// Photocopier package (Merlin Dec 25 2026): GLB/image/video upload,
// exact copies, collect zip law, record, send-to, gift declaration.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  classifyUpload, clampCopyCount, copyFileName, packagePlan,
  parseDestination, validateGiftGold, sendPlan, buildPackageManifest,
  packageReadme, pickRecordMime, showcaseFileName,
  MAX_COPIES, MAX_PACKAGE_BYTES,
} from '../app/hitchhikers-guide/photocopier-package.js';
import { exactCount, planCopies, nextBatch } from '../app/hitchhikers-guide/photocopier.js';

let pass = 0;
const ok = (c, m) => { assert.ok(c, m); pass += 1; };

// upload classification: Mona Lisa GLB, image, video; refuse the rest
ok(classifyUpload({ name: 'mona-lisa.glb', type: '', size: 2048 }).kind === 'model', 'glb is a model');
ok(classifyUpload({ name: 'photo.JPG', type: 'image/jpeg', size: 10 }).kind === 'image', 'jpg image');
ok(classifyUpload({ name: 'clip.mp4', type: 'video/mp4', size: 10 }).kind === 'video', 'mp4 video');
ok(!classifyUpload({ name: 'notes.txt', type: 'text/plain', size: 10 }).ok, 'txt refused plainly');
ok(!classifyUpload({ name: 'huge.glb', type: '', size: 60 * 1048576 }).ok, 'oversize refused');
ok(!classifyUpload({ name: 'empty.glb', type: '', size: 0 }).ok, 'empty refused');

// exact count box law
ok(clampCopyCount(7) === 7 && clampCopyCount(999) === MAX_COPIES && clampCopyCount(0) === 1, 'count clamps 1..42');
ok(exactCount(7, 12) === 7 && exactCount('x', 12) === 12, 'exact count beats preset');
ok(planCopies({ count: 7 }).length === 7, 'plan prints exact count');
ok(nextBatch(7) === 12 && nextBatch(42) === 1, 'batch preset steps above exact count');
ok(copyFileName('Mona Lisa.glb', 'glb', 0, 12) === 'Mona-Lisa-copy-01.glb', 'copy naming');

// collect zip size law: actual duplicates, honest refusal
ok(packagePlan({ size: 1048576, count: 12 }).ok, '12 x 1MB collects');
const over = packagePlan({ size: 10 * 1048576, count: 42 });
ok(!over.ok && over.maxBySize === Math.floor(MAX_PACKAGE_BYTES / (10 * 1048576)), 'overflow names max that fits');
ok(!packagePlan({ size: MAX_PACKAGE_BYTES + 1, count: 1 }).ok, 'single oversize refused');

// destination parsing
ok(parseDestination('friend@example.com').kind === 'email', 'email destination');
ok(parseDestination('@merlin').kind === 'friend' && parseDestination('@merlin').value === 'merlin', '@friend destination');
ok(parseDestination('https://example.com/inbox').kind === 'url', 'external address');
ok(parseDestination('').kind === 'none', 'empty = collect only');
ok(!parseDestination('not a destination!!').ok, 'junk refused');
ok(!parseDestination('http://insecure.example').ok || parseDestination('http://insecure.example').kind !== 'url', 'http not external-send');

// gift declaration: validated, never transferred here
ok(validateGiftGold('').gold === 0 && validateGiftGold('250').gold === 250, 'gift gold parses');
ok(!validateGiftGold('-5').ok && !validateGiftGold('lots').ok, 'bad gift refused');

// send travel law
ok(sendPlan(parseDestination('a@b.co'), true).method === 'share-files', 'share sheet first');
ok(sendPlan(parseDestination('a@b.co'), false).method === 'mailto-plus-zip', 'email fallback');
ok(sendPlan(parseDestination('@friend'), false).method === 'download-plus-manifest', 'friend fallback honest');
ok(sendPlan(parseDestination(''), true).method === 'collect-only', 'no destination collect only');

// manifest + readme paper trail
const manifest = buildPackageManifest({
  originalName: 'mona-lisa.glb', kind: 'model', ext: 'glb', size: 2048,
  sha256: 'abc123', copies: 3, modeId: 'faithful', generation: 2,
  destination: parseDestination('@friend'), giftGold: 250,
  showcase: 'photocopier-showcase-x.mp4', at: '2026-12-25T17:36:00-06:00',
});
ok(manifest.copyCount === 3 && manifest.copies[2] === 'mona-lisa-copy-03.glb', 'manifest lists copies');
ok(manifest.gift.status === 'declared-not-transferred', 'gift declared, not moved');
ok(manifest.original.sha256 === 'abc123', 'hash fingerprints original');
ok(packageReadme(manifest).includes('No gold has moved'), 'readme says it plainly');
ok(buildPackageManifest({ copies: 1 }).gift === null, 'no gift, no gift block');

// record law
ok(pickRecordMime((m) => m === 'video/mp4') === 'video/mp4', 'mp4 first for iPhone');
ok(pickRecordMime(() => false) === '', 'unsupported reads empty');
ok(showcaseFileName(new Date('2026-12-25T17:36:00Z'), 'video/mp4').endsWith('.mp4'), 'showcase name');

// page wiring pins
const page = readFileSync(new URL('../app/hitchhikers-guide/page.jsx', import.meta.url), 'utf8');
for (const pin of ['classifyUpload', 'buildPackageZip', 'collectCopies', 'sendCopies',
  'toggleRecording', 'label="Pack"', 'label="Collect"', 'label="Send"',
  'Copies to print', 'Send to (email, @friend', 'Gift gold declared',
  'no gold moves until the wallet gift system', '.glb,.gltf', 'video/*',
  'GLTFLoader', 'navigator.share', 'mailto:']) {
  ok(page.includes(pin), `page wires ${pin}`);
}
const hole = readFileSync(new URL('../app/hitchhikers-guide/hole3d.js', import.meta.url), 'utf8');
ok(hole.includes('VideoTexture') && hole.includes('glbClone'), 'hole plays video slabs + GLB miniatures');

console.log(`hitchhikers-photocopier-package PASS ${pass}`);
