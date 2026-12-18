// tests/forge-upgrade.test.mjs — Forge editor upgrade: syntax
// highlighting actually colours code and preserves every character
// (ghost double-text guard), run/preview docs, templates, wraps,
// circle orbs + synced editor layers in the page.
// Run: node --test tests/forge-upgrade.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { highlight } from '../app/forge/highlight.js';
import { TEMPLATES, buildPreviewDoc, canRun, consoleBridge } from '../app/forge/run.js';
import { FORGE_WRAPS, forgeWrap, proceduralPattern, wrapBackground } from '../app/forge/wraps.js';

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

const SAMPLES = {
  javascript: 'const x = 42; // answer\nfunction go(name) { return `hi ${name}`; }\nif (x > 1) console.log("big");',
  html: '<!doctype html>\n<html><head><title>T</title></head><body class="dark"><h1 id="a">Hi</h1><!-- note --></body></html>',
  css: '.card { color: #f5c542; padding: 20px; }\n/* note */\nh1 { font-weight: 700; }',
  json: '{\n  "name": "Olympus",\n  "count": 3,\n  "live": true,\n  "none": null\n}',
  markdown: '# Title\n\nSome **bold** and `code` and [a link](https://example.com).\n\n- item',
  python: 'def go(name):\n    # greet\n    return f"hi {name}"\n\nprint(go("Merlin"))',
};

describe('syntax highlighting colours code', () => {
  it('every language emits coloured token spans', () => {
    for (const [lang, code] of Object.entries(SAMPLES)) {
      const html = highlight(code, lang);
      assert.ok(html.includes('class="tok-'), lang + ' has no token spans');
    }
    assert.ok(highlight(SAMPLES.javascript, 'javascript').includes('tok-kw'));
    assert.ok(highlight(SAMPLES.javascript, 'javascript').includes('tok-str'));
    assert.ok(highlight(SAMPLES.html, 'html').includes('tok-tag'));
    assert.ok(highlight(SAMPLES.html, 'html').includes('tok-attr'));
    assert.ok(highlight(SAMPLES.css, 'css').includes('tok-prop'));
    assert.ok(highlight(SAMPLES.json, 'json').includes('tok-key'));
  });
  it('highlighted text is character-for-character the source (no ghost shift)', () => {
    for (const [lang, code] of Object.entries(SAMPLES)) {
      assert.equal(stripTags(highlight(code, lang)), code, lang);
    }
  });
  it('escapes html in code', () => {
    const html = highlight('const s = "<b>&";', 'javascript');
    assert.ok(!html.includes('<b>'));
    assert.ok(html.includes('&lt;b&gt;&amp;'));
  });
});

describe('run / preview', () => {
  it('javascript doc runs user code with console bridge + token', () => {
    const doc = buildPreviewDoc('javascript', 'console.log("hi");', 'forge-run-test');
    assert.ok(doc.includes('console.log("hi")'));
    assert.ok(doc.includes('forge-run-test'));
    assert.ok(doc.includes('id="app"'));
  });
  it('script close tags in user code cannot break out', () => {
    const doc = buildPreviewDoc('javascript', 'const s = "</scr' + 'ipt>";', 't');
    assert.ok(doc.includes('<\\/script>'));
  });
  it('html preview injects bridge into head, css wraps sample page', () => {
    const html = buildPreviewDoc('html', '<html><head><title>x</title></head><body>hi</body></html>', 'tok');
    assert.ok(html.indexOf('tok') < html.indexOf('<title>'));
    const css = buildPreviewDoc('css', '.card { color: red; }', 'tok');
    assert.ok(css.includes('.card { color: red; }'));
    assert.ok(css.includes('class="card"'));
  });
  it('python/json/markdown/text honestly cannot run', () => {
    for (const lang of ['python', 'json', 'markdown', 'text']) {
      assert.equal(canRun(lang), false, lang);
      assert.equal(buildPreviewDoc(lang, 'x', 't'), null, lang);
    }
    assert.ok(consoleBridge('abc').includes('abc'));
  });
});

describe('templates', () => {
  it('7 templates across languages, runnable ones build docs', () => {
    assert.equal(TEMPLATES.length, 7);
    assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, 7);
    for (const t of TEMPLATES) {
      assert.ok(t.content.length > 20, t.id);
      if (canRun(t.lang)) assert.ok(buildPreviewDoc(t.lang, t.content, 't'), t.id);
    }
  });
});

describe('wraps registry', () => {
  it('12 wraps, unique, forge texture paths, no magenta', () => {
    assert.equal(FORGE_WRAPS.length, 12);
    assert.equal(new Set(FORGE_WRAPS.map((w) => w.id)).size, 12);
    for (const w of FORGE_WRAPS) {
      assert.ok(w.planned_path.startsWith('public/textures/forge/'), w.id);
      assert.ok(!/magenta/i.test(w.prompt), w.id);
    }
    assert.ok(wrapBackground('run-orb').backgroundImage.includes('/textures/forge/run-orb.jpg'));
    assert.ok(proceduralPattern(forgeWrap('toolbar-panel')).includes('repeating-linear-gradient'));
    assert.deepEqual(wrapBackground('nope'), {});
  });
});

describe('page wiring', () => {
  const PAGE = readFileSync(new URL('../app/forge/page.jsx', import.meta.url), 'utf8');
  it('synced editor layers: textarea scrolls, pre+gutter translate', () => {
    assert.ok(PAGE.includes('onScroll={syncScroll}'));
    assert.ok(PAGE.includes('preRef.current.style.transform'));
    assert.ok(PAGE.includes('gutterRef.current.style.transform'));
    assert.ok(PAGE.includes('data-testid="forge-highlight"'));
    // keyed single view per tab+language
    assert.ok(PAGE.includes("activeTab.id : 'none') + '-' + (activeTab ? activeTab.lang"));
  });
  it('circle orbs for actions', () => {
    assert.ok(PAGE.includes('forge-orb'));
    assert.ok(PAGE.includes('border-radius: 50%'));
    for (const id of ['forge-run', 'forge-templates', 'forge-import', 'forge-save', 'forge-new']) {
      assert.ok(PAGE.includes(id), id);
    }
  });
  it('run/preview sandboxed, templates, import wired', () => {
    assert.ok(PAGE.includes('sandbox="allow-scripts"'));
    assert.ok(!PAGE.includes('allow-same-origin'));
    assert.ok(PAGE.includes('srcDoc={preview.doc}'));
    assert.ok(PAGE.includes('TEMPLATES.map'));
    assert.ok(PAGE.includes('importFile'));
    assert.ok(PAGE.includes('type="file"'));
  });
});
