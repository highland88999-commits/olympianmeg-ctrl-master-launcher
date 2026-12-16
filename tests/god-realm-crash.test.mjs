// God-realm crash regression (Dec 16 2026): React error #438 on
// iPhone Safari for /god-realm/<god>. Root cause: the route used
// the React 19 / Next 15 idiom `use(params)`, but this app is
// Next 14 / React 18 where params is a plain object, not a
// Promise — use() only accepts a thenable or a context, so it
// threw #438 "An unsupported type was passed to use()".
// (Not #130 invalid element type: every component import in the
// god-realm tree resolves; Apollo worked because its route is
// static and never called use(params).)
// Fix: house pattern useParams() from next/navigation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { godFromRealmSlug } from '../lib/god-realms/portal-media.js';
import { GOD_MENUS } from '../lib/god-menus.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const ROUTE = 'app/god-realm/[god]/page.jsx';

test('route does not pass plain-object params to React use() (#438)', () => {
  const raw = readFileSync(path.join(ROOT, ROUTE), 'utf8');
  // Strip comments: the crash post-mortem in the header names the
  // old idiom, and only live code must be pinned.
  const src = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/import\s*\{[^}]*\buse\b[^}]*\}\s*from\s*'react'/.test(src),
    'no `use` import from react (React 18 has no such export)');
  assert.ok(!/\buse\s*\(\s*params\s*\)/.test(src),
    'never use(params): Next 14 params is a plain object, not a thenable');
  assert.ok(src.includes("import { useParams } from 'next/navigation'"),
    'house pattern: useParams from next/navigation');
  assert.ok(src.includes('useParams()'), 'slug read via useParams()');
});

test('every god slug resolves, unknown slug is null', () => {
  assert.ok(GOD_MENUS.length >= 23, 'all god planets present');
  for (const menu of GOD_MENUS) {
    assert.equal(godFromRealmSlug(menu.god.toLowerCase()), menu.god, menu.god);
    assert.equal(godFromRealmSlug(menu.god), menu.god, menu.god);
  }
  assert.equal(godFromRealmSlug('no-such-god'), null);
  assert.equal(godFromRealmSlug(''), null);
  assert.equal(godFromRealmSlug(undefined), null);
});

test('route renders headless for a god, and null for unknown (node render)', () => {
  // Real render of the route component with only its leaf imports
  // stubbed (3D page + router hook); slug resolution is the real
  // lib code. Pre-fix this threw "(0, import_react.use) is not a
  // function" under React 18 — and #438 under Next's vendored
  // React, where use() exists but rejects a plain object.
  const require = createRequire(path.join(ROOT, 'package.json'));
  const React = require('react');
  const { renderToString } = require('react-dom/server');
  const esbuild = require('esbuild');
  const src = readFileSync(path.join(ROOT, ROUTE), 'utf8');
  const { code } = esbuild.transformSync(src, {
    loader: 'jsx', format: 'cjs', jsx: 'automatic',
  });
  let slug = 'athena';
  const stubs = {
    react: React,
    'next/navigation': { useParams: () => ({ god: slug }) },
    '@/components/god-realms/GodRealmPage': {
      __esModule: true,
      default: ({ god }) => React.createElement('div', null, god),
    },
    '@/lib/god-realms/portal-media': { godFromRealmSlug },
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', code)(
    (id) => stubs[id] ?? require(id), mod, mod.exports,
  );
  const Route = mod.exports.default;
  assert.equal(typeof Route, 'function', 'default export is a component');

  for (const menu of GOD_MENUS) {
    slug = menu.god.toLowerCase();
    // Next 14 also passes params as a plain-object prop; the route
    // must render regardless of it.
    const html = renderToString(
      React.createElement(Route, { params: { god: slug } }),
    );
    assert.equal(html, `<div>${menu.god}</div>`, menu.god);
  }
  slug = 'no-such-god';
  assert.equal(renderToString(React.createElement(Route, { params: { god: slug } })), '');
});
