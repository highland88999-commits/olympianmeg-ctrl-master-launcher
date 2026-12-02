// tests/earth-bolt.test.mjs
//
// Bolt, the living Earth-bolt (Merlin, Nov 30, 2026) — targeted tests.
// Pure lib (expressions, ask validation, shape), the Gemini wiring
// (stubbed fetch — no network), the ask route's auth gate (node),
// and the registry / file-shape pins.
//
// Run: node --test tests/earth-bolt.test.mjs   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  EXPRESSIONS,
  expressionPose,
  isExpression,
  expressionForState,
  HAPPY_AFTER_ANSWER_MS,
} from '../lib/earth-bolt/expressions.js';
import {
  MAX_QUESTION_CHARS,
  validateQuestion,
  buildSystemPrompt,
} from '../lib/earth-bolt/ask.js';
import {
  BOLT_OUTLINE,
  BOLT_DEPTH,
  BOLT_BEVEL,
  BOLT_HEIGHT_M,
  BOLT_PALETTE,
  paletteIsValid,
  outlineIsValid,
} from '../lib/earth-bolt/shape.js';
import { geminiGenerate, requireGeminiKey } from '../lib/artemis/server.js';
import { POST as askPost } from '../app/api/earth-bolt/ask/route.js';
import { GOD_MENUS, godMenuFor, menuArtFor } from '../lib/god-menus.js';
import { SATELLITES } from '../lib/i18n/satellites.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const read = (p) => readFileSync(join(repo, p), 'utf8');
const en = JSON.parse(read('lib/i18n/locales/en.json'));

describe('Bolt expressions (lib/earth-bolt/expressions.js)', () => {
  it('has exactly the five expressions, each with a full pose', () => {
    assert.deepEqual([...EXPRESSIONS].sort(), ['happy', 'idle', 'speaking', 'surprised', 'thinking']);
    for (const name of EXPRESSIONS) {
      assert.ok(isExpression(name), `${name} is an expression`);
      const pose = expressionPose(name);
      assert.ok(Number.isFinite(pose.eyes.scaleY), `${name}: eye scaleY`);
      assert.ok(Number.isFinite(pose.eyes.scaleX), `${name}: eye scaleX`);
      assert.ok(['smile', 'open', 'o', 'flat'].includes(pose.mouth.shape), `${name}: mouth shape`);
      assert.ok(pose.mouth.open >= 0 && pose.mouth.open <= 1, `${name}: mouth open in range`);
      assert.ok(pose.cheeks.flush >= 0 && pose.cheeks.flush <= 1, `${name}: cheek flush in range`);
    }
  });

  it('the poses are visibly distinct where it matters', () => {
    // Happy squints, surprised goes wide, thinking looks away.
    assert.ok(expressionPose('happy').eyes.scaleY < expressionPose('idle').eyes.scaleY, 'happy squints');
    assert.ok(expressionPose('surprised').eyes.scaleY > expressionPose('idle').eyes.scaleY, 'surprised goes wide');
    assert.ok(expressionPose('thinking').eyes.lookX > 0, 'thinking looks aside');
    assert.ok(expressionPose('thinking').brows.raise > expressionPose('idle').brows.raise, 'thinking raises a brow');
    assert.equal(expressionPose('surprised').mouth.shape, 'o', 'surprised mouth is an o');
    assert.equal(expressionPose('speaking').mouth.shape, 'open', 'speaking mouth is open');
    assert.ok(expressionPose('happy').cheeks.flush > expressionPose('idle').cheeks.flush, 'happy blushes harder');
  });

  it('expressionForState follows the Q&A state machine, never random', () => {
    assert.equal(expressionForState({}), 'idle');
    assert.equal(expressionForState({ asking: true }), 'thinking', 'asking -> thinking');
    assert.equal(expressionForState({ speaking: true }), 'speaking', 'answering -> speaking');
    assert.equal(expressionForState({ error: true }), 'surprised', 'error -> surprised');
    assert.equal(expressionForState({ asking: true, speaking: true }), 'thinking', 'asking wins while loading');
    const now = 1_000_000;
    assert.equal(
      expressionForState({ speaking: false, answeredAtMs: now - 1000, nowMs: now }),
      'happy', 'fresh answer -> happy',
    );
    assert.equal(
      expressionForState({ speaking: false, answeredAtMs: now - HAPPY_AFTER_ANSWER_MS - 1, nowMs: now }),
      'idle', 'old answer -> idle again',
    );
    assert.equal(expressionForState({ speaking: false, answeredAtMs: null, nowMs: now }), 'idle');
  });
});

describe('Bolt ask validation + persona (lib/earth-bolt/ask.js)', () => {
  it('rejects an empty question and an over-long one, trims the rest', () => {
    assert.equal(validateQuestion('').ok, false);
    assert.equal(validateQuestion('   ').ok, false);
    assert.equal(validateQuestion(null).ok, false);
    assert.equal(validateQuestion('x'.repeat(MAX_QUESTION_CHARS + 1)).ok, false);
    assert.deepEqual(validateQuestion('  why is the sky blue?  '), { ok: true, question: 'why is the sky blue?' });
    assert.equal(validateQuestion('x'.repeat(MAX_QUESTION_CHARS)).ok, true, 'exactly at the cap passes');
  });

  it('the system prompt is Bolt, short, and never invents', () => {
    const prompt = buildSystemPrompt();
    assert.ok(prompt.includes('Bolt'), 'names Bolt');
    assert.ok(prompt.includes('2 to 4 sentences'), 'keeps answers short');
    assert.ok(/never invent/i.test(prompt), 'never invents a fact');
    assert.ok(/do not know/i.test(prompt), 'says so when it does not know');
    assert.ok(/never claim to be human/i.test(prompt), 'never claims to be human');
  });
});

describe('Bolt shape (lib/earth-bolt/shape.js)', () => {
  it('the outline is a valid closed bolt polygon', () => {
    assert.ok(outlineIsValid(), 'outline valid');
    assert.equal(BOLT_OUTLINE.length, 7, 'seven bolt points');
    assert.ok(BOLT_DEPTH > 0 && BOLT_BEVEL > 0, 'extrude depth + bevel positive');
    assert.equal(BOLT_HEIGHT_M, 2.4, 'Bolt stands 2.4 m');
  });

  it('the palette is all well-formed hex, read off the reference image', () => {
    assert.ok(paletteIsValid(), 'palette valid');
    assert.equal(BOLT_PALETTE.body, '#3aa7e8', 'plush sky-blue body');
    assert.equal(BOLT_PALETTE.rimGlow, '#7fd4ff', 'electric rim glow');
  });
});

describe('Gemini wiring (lib/artemis/server.js — the house module, reused)', () => {
  it('requireGeminiKey throws a 503 when the key is missing', () => {
    const saved = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      assert.throws(() => requireGeminiKey(), (e) => e.status === 503);
    } finally {
      if (saved === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = saved;
    }
  });

  it('geminiGenerate returns the candidate text through a stubbed fetch', async () => {
    const realFetch = globalThis.fetch;
    let seenUrl = '';
    globalThis.fetch = async (url, opts) => {
      seenUrl = String(url);
      assert.equal(opts.method, 'POST');
      const body = JSON.parse(opts.body);
      assert.ok(body.contents[0].parts[0].text.includes('why is the sky blue?'), 'question reaches Gemini');
      return {
        ok: true,
        json: async () => ({ candidates: [{ content: { parts: [{ text: 'Hi, I am Bolt.' }] } }] }),
      };
    };
    try {
      const text = await geminiGenerate('test-key', 'You are Bolt.', 'why is the sky blue?');
      assert.equal(text, 'Hi, I am Bolt.');
      assert.ok(seenUrl.includes('generativelanguage.googleapis.com'), 'calls the Gemini endpoint');
      assert.ok(seenUrl.includes('gemini-3.8-flash'), 'uses the house model');
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('geminiGenerate throws the honest overload message on a 503 upstream', async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: false, status: 503,
      json: async () => ({ error: { message: 'overloaded' } }),
    });
    try {
      await assert.rejects(
        () => geminiGenerate('test-key', 'You are Bolt.', 'hello'),
        /overloaded right now/,
      );
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});

describe('ask route auth gate (app/api/earth-bolt/ask/route.js, node)', () => {
  it('POST without auth is 401 — never a 200, never a 500', async () => {
    const res = await askPost(new Request('http://localhost/api/earth-bolt/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question: 'why is the sky blue?' }),
    }));
    assert.equal(res.status, 401);
    const data = await res.json();
    assert.equal(typeof data.error, 'string');
  });

  it('POST with a garbage bearer never answers — 401 or 503, never 200', async () => {
    const res = await askPost(new Request('http://localhost/api/earth-bolt/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: 'Bearer garbage' },
      body: JSON.stringify({ question: 'why is the sky blue?' }),
    }));
    assert.ok([401, 503].includes(res.status), `status is ${res.status}`);
    const data = await res.json();
    assert.equal(typeof data.error, 'string');
  });
});

describe('ask route file shape (the route type-check rule)', () => {
  it('exports only the handlers and route config — no stray exported const', () => {
    const src = read('app/api/earth-bolt/ask/route.js');
    const consts = [...src.matchAll(/^export const (\w+)/gm)].map((m) => m[1]);
    const fns = [...src.matchAll(/^export async function (\w+)/gm)].map((m) => m[1]);
    assert.deepEqual([...consts, ...fns].sort(), ['POST', 'dynamic', 'runtime']);
    assert.ok(!src.includes('export const AI_UNAVAILABLE_MESSAGE'), 'the unavailable message stays unexported');
    assert.ok(src.includes('const AI_UNAVAILABLE_MESSAGE'), 'the unavailable message exists');
    assert.ok(!src.includes('NextResponse'), 'global Response, not next/server (node-importable)');
  });

  it('wires the house Gemini module and the pure ask helpers', () => {
    const src = read('app/api/earth-bolt/ask/route.js');
    assert.ok(src.includes("from '../../../../lib/artemis/server.js'"), 'imports the artemis server module');
    assert.ok(src.includes('geminiGenerate'), 'calls geminiGenerate');
    assert.ok(src.includes('requireGeminiKey'), 'checks the key');
    assert.ok(src.includes('getUserFromRequest'), 'requires sign-in');
    assert.ok(src.includes("from '../../../../lib/earth-bolt/ask.js'"), 'imports the pure ask helpers');
    assert.ok(src.includes('validateQuestion'), 'validates the question');
    assert.ok(src.includes('aiUnavailable: true'), 'marks AI-unavailable honestly');
    assert.ok(src.includes('earth_bolt_qa'), 'logs best-effort to the staged table');
  });
});

describe('Bolt scene + page file shape', () => {
  it('the scene is procedural — no GLB loader, full disposal, guard on', () => {
    const src = read('components/earth-bolt/BoltScene.jsx');
    assert.ok(!src.includes('GLTFLoader'), 'no GLB loader — Bolt is procedural');
    assert.ok(src.includes('ExtrudeGeometry'), 'the bolt body is an extrusion');
    assert.ok(src.includes('guardCanvasContext'), 'canvas context guard');
    assert.ok(src.includes('renderer.dispose()'), 'renderer disposed on unmount');
    assert.ok(src.includes('expressionPose'), 'expressions drive the rig');
    assert.ok(src.includes('dragLookStep'), 'shared drag-look step');
    assert.ok(src.includes('dampDragLook'), 'shared drag-look damping');
    assert.ok(src.includes("import('three')"), 'three is lazy-loaded');
  });

  it('the page uses the universal controls core and the ASK orb', () => {
    const src = read('app/earth-bolt/page.jsx');
    assert.ok(src.includes('ControlsCore'), 'universal controls core');
    assert.ok(src.includes('world="earth-bolt"'), 'dock key is earth-bolt');
    assert.ok(src.includes('onJump'), 'JUMP wired');
    assert.ok(src.includes('useFullscreen'), 'house fullscreen hook');
    assert.ok(src.includes('ASK'), 'ASK orb');
    assert.ok(src.includes('expressionForState'), 'face follows the Q&A state');
    assert.ok(src.includes('/api/earth-bolt/ask'), 'asks through the route');
    assert.ok(src.includes('BoltScene'), 'renders the scene');
  });
});

describe('Bolt registry (dual-registry rule)', () => {
  it('earth-bolt lives in ATHENA in god-menus.js', () => {
    const athena = GOD_MENUS.find((m) => m.god === 'ATHENA');
    assert.ok(athena.satellites.includes('earth-bolt'), 'ATHENA claims earth-bolt');
    assert.equal(godMenuFor('earth-bolt')?.god, 'ATHENA');
    assert.ok(athena.satellites.length <= 24, 'menu stays inside the 24-satellite cap');
  });

  it('earth-bolt lives in satellites.ts as ATHENA / AI PROGRAMS / THOTH', () => {
    const sat = SATELLITES.find((s) => s.key === 'earth-bolt');
    assert.ok(sat, 'registry entry exists');
    assert.equal(sat.route, '/earth-bolt');
    assert.equal(sat.pos, 'ATHENA');
    assert.equal(sat.section, 'AI PROGRAMS');
    assert.equal(sat.constellation, 'THOTH');
  });

  it('the en locale titles Bolt, and the menu wears the reference image', () => {
    assert.equal(en['sat.earth-bolt.title'], 'Bolt');
    assert.equal(en['sat.earth-bolt.subtitle'], 'The living Earth-bolt — ask it anything');
    assert.equal(menuArtFor('earth-bolt'), '/images/menu/programs/earth-bolt.webp');
    assert.ok(existsSync(join(repo, 'public/images/menu/programs/earth-bolt.webp')), 'menu art on disk');
  });
});

describe('Bolt Q&A SQL (supabase/earth-bolt-qa.sql — STAGED, NOT RUN)', () => {
  it('creates the table, RLS on, no direct access — and drops nothing', () => {
    const sql = read('supabase/earth-bolt-qa.sql');
    assert.ok(sql.includes('STAGED — NOT RUN'), 'staged, never run');
    assert.ok(sql.includes('create table if not exists public.earth_bolt_qa'), 'creates the table');
    assert.ok(sql.includes('enable row level security'), 'RLS on');
    assert.ok(sql.includes('"earth_bolt_qa: no direct access"'), 'no-direct-access policy');
    assert.ok(!/drop table/i.test(sql), 'no drop table');
    assert.ok(!/delete from/i.test(sql), 'no delete');
    assert.ok(!/guardrail/i.test(sql), 'no guardrail anywhere');
  });
});
