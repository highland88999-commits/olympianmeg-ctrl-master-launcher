import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  REALM_GUIDE,
  buildGuidePrompt,
  extractGeminiText,
  geminiFailureMessage,
  realmLink,
} from '../lib/agent-forge/guide.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const page = readFileSync(join(root, 'app/agent-forge/page.tsx'), 'utf8');
const route = readFileSync(join(root, 'app/api/user-agents/route.ts'), 'utf8');

test('guide: every listed realm route is a real app directory', () => {
  for (const [routePath] of REALM_GUIDE) {
    if (routePath === '/') continue;
    assert.ok(
      existsSync(join(root, 'app', routePath.slice(1))),
      `${routePath} must exist under app/`
    );
  }
});

test('guide prompt carries full tappable links and the no-invent rule', () => {
  const prompt = buildGuidePrompt();
  assert.ok(prompt.includes('https://olympusverse.com/mars-2'));
  assert.ok(prompt.includes('https://olympusverse.com/earth-2'));
  assert.ok(/Never invent/.test(prompt));
  assert.equal(realmLink('/'), 'https://olympusverse.com');
});

test('extractGeminiText joins all parts, empty when none', () => {
  assert.equal(
    extractGeminiText({ candidates: [{ content: { parts: [{ text: 'a' }, { text: 'b' }] } }] }),
    'ab'
  );
  assert.equal(extractGeminiText({ error: { message: 'bad key' } }), '');
  assert.equal(extractGeminiText(null), '');
});

test('failure messages are honest: status, provider reason, block reason', () => {
  const refused = geminiFailureMessage(400, { error: { message: 'API key not valid' } });
  assert.ok(refused.includes('400') && refused.includes('API key not valid'));
  assert.ok(geminiFailureMessage(200, { promptFeedback: { blockReason: 'SAFETY' } }).includes('SAFETY'));
  assert.ok(
    geminiFailureMessage(200, { candidates: [{ finishReason: 'MAX_TOKENS' }] }).includes('MAX_TOKENS')
  );
  for (const m of [refused]) assert.ok(!/synthesized/i.test(m));
});

test('route: no synthesized-empty reply; errors checked and not persisted as answers', () => {
  assert.ok(!route.includes('No response synthesized'));
  assert.ok(route.includes('geminiFailureMessage(status, data)'));
  assert.ok(route.includes('buildGuidePrompt()'));
  assert.ok(route.includes("'x-goog-api-key'"), 'key in header, proven responder pattern');
  assert.ok(!route.includes('generateContent?key='), 'key never in URL');
  assert.ok(route.includes('status: 503'), 'missing key is an honest 503');
  assert.ok(route.includes('status: 502'), 'provider refusal is an honest 502');
});

test('page: phone layout — no 100vw, no horizontal scroll, sections stack', () => {
  assert.ok(!page.includes('w-screen'));
  assert.ok(page.includes('overflow-x-hidden'));
  assert.ok(page.includes('overflow-y-auto lg:overflow-hidden'), 'one scrolling column on phone');
  assert.ok(page.includes('text-base sm:text-xs'), '16px inputs stop iOS focus zoom');
  assert.ok(page.includes('min-w-0'));
});

test('page: portal gutter keeps master-portal orb off bubbles and TRANSMIT', () => {
  const gutters = page.match(/pr-\[4\.75rem\]/g) || [];
  assert.ok(gutters.length >= 2, 'messages + composer both reserve the gutter');
  assert.ok(page.includes('TRANSMIT'));
});

test('page: chat errors surface honestly and links render tappable', () => {
  assert.ok(page.includes('chatError'));
  assert.ok(page.includes('setChatInput(msg)'), 'failed message restored, not lost');
  assert.ok(page.includes('renderLinkedText(entry.text)'));
});

test('wraps: page ids match the graphics package map exactly', () => {
  const ids = [...new Set([...page.matchAll(/wrap(?:Cover|Tile)\('([^']+)'\)/g)].map((m) => m[1]))];
  assert.equal(ids.length, 8);
  for (const id of ids) assert.ok(id.startsWith('agent-forge-'), id);
});
