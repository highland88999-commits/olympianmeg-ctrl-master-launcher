// tests/r3f-canvas-hooks.test.mjs
// R3F HOOKS OUTSIDE CANVAS (Merlin, Dec 28 2026 crash: "R3F hooks
// can only be used within the Canvas component!").
//
// Root cause pinned here: ColosseumScene called useVideoTexture x3
// + useFrame in the component that renders <Canvas> itself, so
// opening the Colosseum plot threw before the Canvas mounted.
// Fix: hooks/drei live in ColosseumWorld, rendered inside the
// Canvas under Suspense; the outer component owns only the guard,
// the div and the Canvas (same split as ApparelRoomScene).
//
// Sweep (AST, cross-file, 2,316 candidate files): GAZE / SNAP /
// secondary / Thanos components import nothing from @react-three
// and are clean; the only other hit, basketball InputLayer
// (useThree), is passed as children to GameCanvas, which renders
// {children} inside its Canvas — verified by hand, not pinned
// here because children-prop placement is not lexical.
//
// Run: node --test tests/r3f-canvas-hooks.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const parser = require('../node_modules/next/dist/compiled/babel/parser.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Analyse one file: R3F hook imports, drei component imports, the
// Canvas local name, named functions, their hook calls and JSX
// usages (with lexical in-Canvas flag).
function analyse(src) {
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx', 'typescript'] });
  const r3fHooks = new Set(), dreiComps = new Set(), canvasNames = new Set();
  for (const n of ast.program.body) {
    if (n.type !== 'ImportDeclaration' || !/^@react-three\//.test(n.source.value)) continue;
    for (const s of n.specifiers) {
      const imported = s.type === 'ImportDefaultSpecifier' ? 'default'
        : s.type === 'ImportNamespaceSpecifier' ? '*' : (s.imported.name || s.imported.value);
      if (imported === 'Canvas') canvasNames.add(s.local.name);
      else if (/^use[A-Z]/.test(imported)) r3fHooks.add(s.local.name);
      else if (/^[A-Z]/.test(imported)) dreiComps.add(s.local.name);
    }
  }
  const fns = new Map();
  const getFn = (name) => {
    if (!fns.has(name)) fns.set(name, { name, hookCalls: [], jsx: [], rendersCanvas: false });
    return fns.get(name);
  };
  const stack = []; let canvasDepth = 0; const saved = [];
  const walk = (n, parent, key) => {
    if (!n || typeof n.type !== 'string') return;
    let pushed = false, canvasPushed = false;
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init
        && n.init.type === 'CallExpression' && /^(memo|forwardRef)$/.test(n.init.callee.name || '')) {
      const inner = n.init.arguments.find((a) => /Function/.test(a.type));
      if (inner && !inner.__alias) inner.__alias = n.id.name;
    }
    let fnName = null;
    if (parent && parent.type === 'ExportDefaultDeclaration' && /Function/.test(n.type)) fnName = n.id ? n.id.name : 'default';
    else if (n.type === 'FunctionDeclaration' && n.id) fnName = n.id.name;
    else if (/Function/.test(n.type) && parent) {
      if (parent.type === 'VariableDeclarator' && parent.id.type === 'Identifier' && key === 'init') fnName = parent.id.name;
      else if (n.__alias) fnName = n.__alias;
    }
    if (fnName) { stack.push(getFn(fnName)); saved.push(canvasDepth); canvasDepth = 0; pushed = true; }
    const cur = stack[stack.length - 1];
    if (n.type === 'JSXElement' && cur) {
      const tag = n.openingElement.name;
      const tagName = tag.type === 'JSXIdentifier' ? tag.name : null;
      if (tagName) {
        if (canvasNames.has(tagName)) { canvasDepth++; canvasPushed = true; cur.rendersCanvas = true; }
        else cur.jsx.push({ tag: tagName, inCanvas: canvasDepth > 0 });
      }
    }
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && cur
        && r3fHooks.has(n.callee.name)) cur.hookCalls.push(n.callee.name);
    for (const k of Object.keys(n)) {
      if (k === 'loc' || k === '__alias') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach((c) => walk(c, n, k));
      else if (v && typeof v === 'object') walk(v, n, k);
    }
    if (canvasPushed) canvasDepth--;
    if (pushed) { stack.pop(); canvasDepth = saved.pop(); }
  };
  walk(ast.program, null, null);
  return { r3fHooks, dreiComps, fns };
}

// A function is safely inside a Canvas when it is rendered inside
// one lexically, or rendered by a function that is (fixpoint).
function insideCanvasFns(fns) {
  const inside = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const fn of fns.values()) {
      for (const u of fn.jsx) {
        if ((u.inCanvas || inside.has(fn.name)) && fns.has(u.tag) && !inside.has(u.tag)) {
          inside.add(u.tag); changed = true;
        }
      }
    }
  }
  return inside;
}

const SCENE_FILES = [
  'app/skyscraper/components/ColosseumScene.jsx',
  'app/skyscraper/components/ApparelRoomScene.jsx',
  'app/skyscraper/components/DeathStarScene.jsx',
  'app/skyscraper/components/Floor4.jsx',
];

describe('no R3F hook outside Canvas in the tower plot scenes', () => {
  for (const file of SCENE_FILES) {
    it(`${file}: Canvas owner calls no R3F hook; hook callers render inside Canvas`, () => {
      const { dreiComps, fns } = analyse(read(file));
      const inside = insideCanvasFns(fns);
      for (const fn of fns.values()) {
        if (fn.rendersCanvas) {
          assert.deepEqual(fn.hookCalls, [],
            `${fn.name} renders <Canvas> but calls R3F hooks: ${fn.hookCalls.join(', ')}`);
          const stray = fn.jsx.filter((u) => !u.inCanvas && dreiComps.has(u.tag));
          assert.deepEqual(stray, [],
            `${fn.name} renders drei outside Canvas: ${stray.map((u) => u.tag).join(', ')}`);
        }
        if (fn.hookCalls.length) {
          assert.ok(inside.has(fn.name),
            `${fn.name} calls ${fn.hookCalls.join(', ')} but is never rendered inside a Canvas`);
        }
      }
    });
  }

  it('ColosseumWorld carries the video textures + frame loop, inside Suspense in Canvas', () => {
    const src = read('app/skyscraper/components/ColosseumScene.jsx');
    const { fns } = analyse(src);
    assert.deepEqual(fns.get('ColosseumScene').hookCalls, []);
    assert.ok(fns.get('ColosseumWorld').hookCalls.includes('useVideoTexture'));
    assert.ok(fns.get('ColosseumWorld').hookCalls.includes('useFrame'));
    assert.match(src, /<Suspense fallback=\{null\}>\s*<ColosseumWorld onOpenFullscreen=\{onOpenFullscreen\} \/>/);
  });
});

describe('GAZE / SNAP / secondary / Thanos stay DOM-only (no R3F)', () => {
  const DOM_FILES = [
    'components/combat/AttackOrbCombat.jsx',
    'components/combat/ThanosSnap.jsx',
    'components/combat/useCombatMode.js',
    'components/combat/CreatureHealthBar.jsx',
    'components/world/UniversalRealmShell.jsx',
    'components/world/ControlsCore.jsx',
    'lib/combat/medusa-gaze.js',
    'lib/combat/thanos-snap.js',
  ];
  for (const file of DOM_FILES) {
    it(`${file} imports nothing from @react-three`, () => {
      assert.doesNotMatch(read(file), /@react-three\//);
    });
  }
});
