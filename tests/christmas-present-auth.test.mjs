// tests/christmas-present-auth.test.mjs
// Christmas present pill bug + lighting (Merlin, Nov 28, 2026) — pure helpers.
//
//   Pill bug: the present component posted its claim with NO Authorization
//   header while both seasonal routes read ONLY `Bearer <token>`, so the
//   claim 401d for EVERY user and the gold pill "Sign in to collect your
//   present" fired on every tap. presentAuthHeaders builds the header
//   from the same session signal the hub uses; presentDeniedMessage
//   never surfaces the economy route's gold wording for a present.
//   Lighting: each present is its own light source (emissive + halo,
//   no real point light per present); the tree carries its own aura.
//   Claimed presents stay dim.
//
// Run: node --test tests/christmas-present-auth.test.mjs   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  presentAuthHeaders,
  presentDeniedMessage,
  presentSignInMessage,
} from '../lib/seasonal/present-auth.js';
import {
  PRESENT_GLOW,
  presentGlowParams,
} from '../lib/seasonal/hub-christmas-fx.js';
import {
  TREE_AURA_SCALE,
  TREE_AURA_OPACITY,
  TREE_FOLIAGE_EMISSIVE_INTENSITY,
  TREE_ORNAMENT_EMISSIVE_INTENSITY,
  TREE_ORNAMENT_METALNESS,
} from '../lib/seasonal/tree.js';

describe('presentAuthHeaders — the Bearer header the seasonal routes require', () => {
  it('signed out (no session) -> no header, so the caller must not call the server', () => {
    assert.deepEqual(presentAuthHeaders(null), {});
    assert.deepEqual(presentAuthHeaders(undefined), {});
    assert.deepEqual(presentAuthHeaders({}), {});
    assert.deepEqual(presentAuthHeaders({ access_token: '' }), {});
  });

  it('signed in -> Bearer <access_token>, the same signal the hub reads', () => {
    assert.deepEqual(
      presentAuthHeaders({ access_token: 'tok-123' }),
      { Authorization: 'Bearer tok-123' }
    );
  });
});

describe('presentDeniedMessage — a 401 after a token was sent', () => {
  it('passes a real server message through', () => {
    assert.equal(
      presentDeniedMessage('Your session has expired. Please sign in again.'),
      'Your session has expired. Please sign in again.'
    );
  });

  it('never surfaces the economy route gold wording for a present', () => {
    assert.equal(
      presentDeniedMessage('Sign in to use gold.'),
      'Your session has expired. Please sign in again.'
    );
  });

  it('falls back to the expired-session message when the server says nothing', () => {
    assert.equal(presentDeniedMessage(undefined), 'Your session has expired. Please sign in again.');
    assert.equal(presentDeniedMessage(''), 'Your session has expired. Please sign in again.');
    assert.equal(presentDeniedMessage(null), 'Your session has expired. Please sign in again.');
  });
});

describe('presentSignInMessage — the toast for a user with no session', () => {
  it('is the gold pill wording from the screenshot', () => {
    assert.equal(presentSignInMessage(), 'Sign in to collect your present');
  });
});

describe('presentGlowParams — each present is its own light source', () => {
  it('unclaimed presents glow (emissive + halo), no real point light needed', () => {
    const g = presentGlowParams(false);
    assert.equal(g.emissiveIntensity, PRESENT_GLOW.emissiveIntensity);
    assert.ok(g.emissiveIntensity > 0, 'wrapping must glow');
    assert.equal(g.ribbonEmissiveIntensity, PRESENT_GLOW.ribbonEmissiveIntensity);
    assert.ok(g.ribbonEmissiveIntensity > 0, 'ribbon must glow');
    assert.equal(g.haloOpacity, PRESENT_GLOW.haloOpacity);
    assert.ok(g.haloOpacity > 0, 'halo must show');
    assert.ok(PRESENT_GLOW.haloScale > 1, 'halo must be wider than the box');
  });

  it('claimed presents stay dim', () => {
    const lit = presentGlowParams(false);
    const dim = presentGlowParams(true);
    assert.ok(dim.emissiveIntensity < lit.emissiveIntensity);
    assert.ok(dim.ribbonEmissiveIntensity < lit.ribbonEmissiveIntensity);
    assert.ok(dim.haloOpacity < lit.haloOpacity);
  });
});

describe('tree aura — the tree is its own light source, with an aura', () => {
  it('the aura is wide (about twice the tree) and soft, not a hard disc', () => {
    assert.ok(TREE_AURA_SCALE >= 60, 'aura must wrap the whole tree');
    assert.ok(TREE_AURA_OPACITY > 0 && TREE_AURA_OPACITY < 0.5, 'aura must glow without washing out');
  });

  it('foliage and baubles carry emissive so they never read black in the dark', () => {
    assert.ok(TREE_FOLIAGE_EMISSIVE_INTENSITY > 0);
    assert.ok(TREE_ORNAMENT_EMISSIVE_INTENSITY > 0);
    assert.ok(TREE_ORNAMENT_METALNESS < 1, 'full-metal baubles with no env map reflect nothing');
  });
});
