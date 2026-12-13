// tests/solar-suite-round7.test.mjs
// Solar Suite Round 7 — custom graphics (Merlin "Continue?"
// Dec 13, 2026; plan §6 moderation guard, §13 Round 7).
// JPEG/PNG/WebP only, 8 MB cap, server-side magic-byte match,
// private by default, report + takedown-first, allowance
// counted (recorded, never charged), Muse directing lifted
// only inside the same guards.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  CUSTOM_GRAPHIC_MAX_BYTES, CUSTOM_GRAPHIC_ACCEPT, sniffImageType,
  validateCustomGraphicUpload, verifyCustomGraphicBytes,
  isCustomGraphicId, canServeCustomGraphic, statusAfterReport,
  statusAfterReview, customGraphicToClient, systemCustomGraphics,
  applyCustomGraphic, removeCustomGraphic,
} from '../lib/solar/custom-graphics.js';
import {
  CUSTOM_GRAPHICS_HOOK, distinctGraphicsUsed, graphicsAllowance, planetWrap,
} from '../lib/solar/wraps.js';
import { planetFromPick } from '../lib/solar/systems.js';
import { applyPlanetWrap } from '../lib/solar/blueprints.js';
import {
  ALTERATION_VOCABULARY, applyAlteration, systemContext, alterationErrorText,
} from '../lib/solar/alterations.js';

const GID = '123e4567-e89b-12d3-a456-426614174000';
const GID2 = '223e4567-e89b-12d3-a456-426614174001';
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0, 0]);

function system() {
  return {
    id: 'sys-2000,0,0',
    coordinates: { x: 2000, y: 0, z: 0 },
    ringCount: 3,
    stars: [{ type: 'yellow', baseInterior: 'mars-outpost' }],
    planets: [
      {
        id: 'planet-1', kind: 'desert', archetypeId: 'desert', source: 'scratch',
        radius: 9, ring: 0, wrapId: null, customGraphicId: null, placements: [],
      },
      {
        id: 'planet-2', kind: 'ocean', archetypeId: 'ocean', source: 'prebuilt',
        radius: 10, ring: 1, wrapId: null, customGraphicId: null, placements: [],
      },
    ],
  };
}

describe('custom graphic validation (the guard, plan §6)', () => {
  it('accept list is JPEG/PNG/WebP, cap 8 MB', () => {
    assert.equal(CUSTOM_GRAPHIC_ACCEPT, 'image/jpeg,image/png,image/webp');
    assert.equal(CUSTOM_GRAPHIC_MAX_BYTES, 8 * 1024 * 1024);
    assert.equal(CUSTOM_GRAPHICS_HOOK.available, true);
  });

  it('declared upload: wrong type and oversize refused', () => {
    assert.equal(validateCustomGraphicUpload({ contentType: 'image/gif', sizeBytes: 100 }).error, 'wrong-type');
    assert.equal(validateCustomGraphicUpload({ contentType: 'text/html', sizeBytes: 100 }).error, 'wrong-type');
    assert.equal(validateCustomGraphicUpload({
      contentType: 'image/png', sizeBytes: CUSTOM_GRAPHIC_MAX_BYTES + 1,
    }).error, 'too-large');
    assert.equal(validateCustomGraphicUpload({ contentType: 'image/png', sizeBytes: 0 }).error, 'bad-size');
    assert.equal(validateCustomGraphicUpload({
      contentType: 'image/webp', sizeBytes: CUSTOM_GRAPHIC_MAX_BYTES,
    }).ok, true);
  });

  it('magic bytes sniff the real type', () => {
    assert.equal(sniffImageType(JPEG), 'image/jpeg');
    assert.equal(sniffImageType(PNG), 'image/png');
    assert.equal(sniffImageType(WEBP), 'image/webp');
    assert.equal(sniffImageType(GIF), null);
    assert.equal(sniffImageType(new Uint8Array([1, 2])), null);
    assert.equal(sniffImageType(null), null);
  });

  it('server-side verify: MIME mismatch refused, match passes', () => {
    // A GIF renamed to .png: declared PNG, bytes say otherwise.
    assert.equal(verifyCustomGraphicBytes({
      declaredType: 'image/png', actualSizeBytes: 100, headBytes: GIF,
    }).error, 'not-an-image');
    // A real JPEG claiming to be a PNG.
    assert.equal(verifyCustomGraphicBytes({
      declaredType: 'image/png', actualSizeBytes: 100, headBytes: JPEG,
    }).error, 'mime-mismatch');
    assert.equal(verifyCustomGraphicBytes({
      declaredType: 'image/webp', actualSizeBytes: CUSTOM_GRAPHIC_MAX_BYTES + 1, headBytes: WEBP,
    }).error, 'too-large');
    assert.deepEqual(verifyCustomGraphicBytes({
      declaredType: 'image/jpeg', actualSizeBytes: 2048, headBytes: JPEG,
    }), { ok: true, contentType: 'image/jpeg' });
  });
});

describe('private by default + takedown first', () => {
  it('only ready is served; report hides at once; review restores/removes', () => {
    assert.equal(canServeCustomGraphic('ready'), true);
    assert.equal(canServeCustomGraphic('hidden'), false);
    assert.equal(canServeCustomGraphic('removed'), false);
    assert.equal(canServeCustomGraphic('uploading'), false);
    assert.equal(statusAfterReport('ready'), 'hidden');
    assert.equal(statusAfterReport('hidden'), 'hidden');
    assert.equal(statusAfterReview('hidden', 'restore'), 'ready');
    assert.equal(statusAfterReview('hidden', 'remove'), 'removed');
    assert.equal(statusAfterReview('ready', 'remove'), null);
    assert.equal(statusAfterReview('hidden', 'shrug'), null);
  });

  it('client shape never leaks storage path or owner', () => {
    const client = customGraphicToClient({
      id: GID, owner_id: 'someone', name: 'mine', content_type: 'image/png',
      size_bytes: 10, storage_path: 'someone/secret.png', status: 'ready',
      created_at: '2026-12-13T00:00:00Z',
    });
    assert.equal(client.storage_path, undefined);
    assert.equal(client.owner_id, undefined);
    assert.equal(client.status, 'ready');
  });

  it('ids are uuid-shaped; junk never wears', () => {
    assert.equal(isCustomGraphicId(GID), true);
    assert.equal(isCustomGraphicId('custom-graphic'), false);
    assert.equal(isCustomGraphicId('../../etc'), false);
    assert.equal(applyCustomGraphic(system(), 'planet-1', 'nope').error, 'unknown-custom-graphic');
  });
});

describe('wearing it (decided scope: from-scratch planet surfaces)', () => {
  it('applies to scratch, refuses pre-built, removes cleanly', () => {
    const worn = applyCustomGraphic(system(), 'planet-1', GID);
    assert.equal(worn.system.planets[0].customGraphicId, GID);
    assert.equal(applyCustomGraphic(system(), 'planet-2', GID).error, 'custom-graphic-scope');
    assert.equal(applyCustomGraphic(system(), 'planet-9', GID).error, 'unknown-planet');
    const off = removeCustomGraphic(worn.system, 'planet-1');
    assert.equal(off.system.planets[0].customGraphicId, null);
    assert.equal(removeCustomGraphic(system(), 'planet-1').error, 'no-custom-graphic');
    assert.deepEqual(systemCustomGraphics(worn.system), [{ planetId: 'planet-1', graphicId: GID }]);
  });

  it('catalog pick takes the graphic off; wrap underneath is the fallback', () => {
    const worn = applyCustomGraphic(system(), 'planet-1', GID).system;
    assert.equal(planetWrap(worn.planets[0]).customGraphicId, GID);
    assert.ok(planetWrap(worn.planets[0]).wrapId, 'fallback wrap present');
    const picked = applyPlanetWrap(worn, 'planet-1', 'solar-meadow-grass').system;
    assert.equal(picked.planets[0].customGraphicId, null);
    assert.equal(picked.planets[0].wrapId, 'solar-meadow-grass');
  });

  it('a from-scratch pick is born wearing it; pre-built picks drop it', () => {
    const scratch = planetFromPick(
      { archetypeId: 'desert', source: 'scratch', customGraphicId: GID }, 0,
    );
    assert.equal(scratch.customGraphicId, GID);
    const prebuilt = planetFromPick(
      { archetypeId: 'desert', source: 'prebuilt', customGraphicId: GID }, 0,
    );
    assert.equal(prebuilt.customGraphicId, null);
  });
});

describe('distinct-graphics allowance counts custom graphics', () => {
  it('one graphic on two planets counts once; 5c beyond 20 recorded', () => {
    const sys = system();
    sys.planets[0].customGraphicId = GID;
    sys.planets.push({
      id: 'planet-3', kind: 'ice', archetypeId: 'ice', source: 'scratch',
      radius: 7, ring: 2, wrapId: null, customGraphicId: GID, placements: [],
    });
    assert.deepEqual(distinctGraphicsUsed(sys), [`custom:${GID}`]);
    assert.equal(graphicsAllowance(sys).used, 1);

    const many = system();
    many.planets = Array.from({ length: 21 }, (_, i) => ({
      id: `planet-${i + 1}`, kind: 'desert', archetypeId: 'desert', source: 'scratch',
      radius: 9, ring: 0, wrapId: null, placements: [],
      customGraphicId: `123e4567-e89b-12d3-a456-4266141740${String(i).padStart(2, '0')}`,
    }));
    const allowance = graphicsAllowance(many);
    assert.equal(allowance.used, 21);
    assert.equal(allowance.free, 20);
    assert.equal(allowance.extra, 1);
    assert.equal(allowance.priceDueCents, 5);
  });
});

describe('Muse directing custom graphics (Round 5 refusal lifted, guards kept)', () => {
  it('vocabulary carries the two new directions', () => {
    const ops = ALTERATION_VOCABULARY.map((v) => v.op);
    assert.ok(ops.includes('planet.custom-graphic'));
    assert.ok(ops.includes('planet.custom-graphic-remove'));
    const ctx = systemContext(system());
    assert.ok(ctx.canChange.some((c) => c.op === 'planet.custom-graphic'));
  });

  it('unverified graphic refused; verified own ready graphic applies', () => {
    const alt = { op: 'planet.custom-graphic', planetId: 'planet-1', customGraphicId: GID };
    assert.equal(applyAlteration(system(), alt).error, 'custom-graphic-not-verified');
    assert.equal(applyAlteration(system(), alt, {
      verifiedCustomGraphicIds: [GID2],
    }).error, 'custom-graphic-not-verified');
    const ok = applyAlteration(system(), alt, { verifiedCustomGraphicIds: [GID] });
    assert.equal(ok.system.planets[0].customGraphicId, GID);
    assert.match(ok.summary, /private to your planet/);
    // pre-built planet: scope refusal even when verified
    assert.equal(applyAlteration(system(), {
      op: 'planet.custom-graphic', planetId: 'planet-2', customGraphicId: GID,
    }, { verifiedCustomGraphicIds: [GID] }).error, 'custom-graphic-scope');
  });

  it('bases, ports and placements stay catalog-only (call 29 open)', () => {
    assert.equal(applyAlteration(system(), {
      op: 'base.wrap', starIndex: 0, surface: 'wall', wrapId: 'custom-graphic',
    }).error, 'custom-graphic-scope');
    assert.equal(applyAlteration(system(), {
      op: 'port.wrap', surface: 'arm', wrapId: 'custom-graphic',
    }).error, 'custom-graphic-scope');
    assert.equal(applyAlteration(system(), {
      op: 'planet.wrap', planetId: 'planet-1', wrapId: 'custom-graphic',
    }).error, 'custom-graphic-needs-id');
    assert.match(alterationErrorText('custom-graphic-scope'), /from-scratch/);
  });

  it('removal is a deletion, stated before applying', () => {
    const worn = applyCustomGraphic(system(), 'planet-1', GID).system;
    const preview = applyAlteration(worn, {
      op: 'planet.custom-graphic-remove', planetId: 'planet-1',
    });
    assert.equal(preview.needsConfirmation, true);
    assert.equal(preview.deletions.length, 1);
    const done = applyAlteration(worn, {
      op: 'planet.custom-graphic-remove', planetId: 'planet-1',
    }, { confirm: true });
    assert.equal(done.system.planets[0].customGraphicId, null);
  });

  it('allowance growth past the free 20 is stated, recorded, not charged', () => {
    const sys = system();
    sys.planets = Array.from({ length: 20 }, (_, i) => ({
      id: `planet-${i + 1}`, kind: 'desert', archetypeId: 'desert', source: 'scratch',
      radius: 9, ring: 0, wrapId: null, placements: [],
      customGraphicId: `123e4567-e89b-12d3-a456-4266141740${String(i).padStart(2, '0')}`,
    }));
    sys.planets.push({
      id: 'planet-21', kind: 'ice', archetypeId: 'ice', source: 'scratch',
      radius: 7, ring: 0, wrapId: null, customGraphicId: null, placements: [],
    });
    const preview = applyAlteration(sys, {
      op: 'planet.custom-graphic', planetId: 'planet-21', customGraphicId: GID2,
    }, { verifiedCustomGraphicIds: [GID2] });
    assert.equal(preview.needsConfirmation, true);
    assert.equal(preview.costs.graphicsCentsDue, 5);
  });

  it('planet.add with an unverified graphic is refused whole', () => {
    assert.equal(applyAlteration(system(), {
      op: 'planet.add',
      pick: { archetypeId: 'ice', source: 'scratch', customGraphicId: GID },
    }).error, 'custom-graphic-not-verified');
    const ok = applyAlteration(system(), {
      op: 'planet.add',
      pick: { archetypeId: 'ice', source: 'scratch', customGraphicId: GID },
    }, { verifiedCustomGraphicIds: [GID] });
    assert.ok(ok.system.planets.some((p) => p.customGraphicId === GID));
  });
});

describe('wiring (route, picker, renderer, SQL)', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

  it('API route verifies bytes server-side and hides on report', () => {
    const route = read('app/api/solar-custom-graphics/route.js');
    assert.match(route, /verifyCustomGraphicBytes/);
    assert.match(route, /statusAfterReport/);
    assert.match(route, /canServeCustomGraphic/);
    assert.match(route, /createSignedUploadUrl/);
    assert.match(route, /createSignedUrl/);
    assert.match(route, /requireOwner/);
    assert.match(route, /pending: true/);
    // route modules export handlers + config only
    assert.doesNotMatch(route, /export const (?!dynamic|GET|POST|DELETE)/);
  });

  it('connector route verifies owner + ready in the same request', () => {
    const route = read('app/api/muse-connector/route.js');
    assert.match(route, /verifiedCustomGraphicIds/);
    assert.match(route, /solar_custom_graphics/);
    assert.match(route, /graphic\.owner_id !== userId/);
    assert.match(route, /graphic\.status !== 'ready'/);
  });

  it('picker square is a real upload; report orb in system view', () => {
    const picker = read('components/solar/TexturePicker.jsx');
    assert.match(picker, /uploadCustomGraphic/);
    assert.match(picker, /CUSTOM_GRAPHIC_ACCEPT/);
    assert.doesNotMatch(picker, /coming soon/);
    const suite = read('components/solar/SolarSuite.jsx');
    assert.match(suite, /Report this graphic/);
    assert.match(suite, /reportCustomGraphic/);
    const builder = read('components/solar/PlanetBuilder.jsx');
    assert.match(builder, /applyCustomGraphic/);
  });

  it('renderer wears it mirrored, fallback underneath', () => {
    const render = read('lib/solar/render.js');
    assert.match(render, /loadCustomGraphic/);
    assert.match(render, /\/api\/solar-custom-graphics\?id=/);
    assert.match(render, /MirroredRepeatWrapping/);
  });

  it('migration is idempotent, private bucket, verification commented', () => {
    assert.ok(existsSync(new URL('../supabase/solar-custom-graphics.sql', import.meta.url)));
    const sql = read('supabase/solar-custom-graphics.sql');
    assert.match(sql, /create table if not exists public\.solar_custom_graphics/);
    assert.match(sql, /create table if not exists public\.solar_custom_graphic_reports/);
    assert.match(sql, /'solar-custom-graphics',\s*\n\s*'solar-custom-graphics',\s*\n\s*false,/);
    assert.match(sql, /8388608/);
    assert.match(sql, /on conflict \(id\) do nothing/);
    assert.match(sql, /-- select id, public, file_size_limit/);
    assert.doesNotMatch(sql, /^\s*(drop table|delete from|truncate)/im);
  });
});
