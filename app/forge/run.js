// Forge — run/preview documents and starter templates.
// Pure functions, zero dependencies. User code only ever runs inside
// a sandboxed iframe (sandbox="allow-scripts", no same-origin), so it
// cannot touch this page, its storage, or Olympus. Console output is
// bridged back with postMessage carrying a per-run token.

export const RUN_TOKEN_PREFIX = 'forge-run-';

export function makeRunToken() {
  return RUN_TOKEN_PREFIX + Math.random().toString(36).slice(2, 10);
}

function escapeScriptClose(s) {
  return String(s).replace(/<\/script/gi, '<\\/script');
}

/** Console bridge injected into preview documents. */
export function consoleBridge(token) {
  return [
    '<script>',
    '(function(){',
    'var TOKEN=' + JSON.stringify(token) + ';',
    'function send(level,args){try{parent.postMessage({forgeRun:TOKEN,level:level,',
    'text:Array.prototype.map.call(args,function(a){',
    'try{return typeof a==="string"?a:JSON.stringify(a);}catch(e){return String(a);}',
    '}).join(" ")},"*");}catch(e){}}',
    '["log","info","warn","error"].forEach(function(level){',
    'var orig=console[level];',
    'console[level]=function(){send(level,arguments);if(orig)orig.apply(console,arguments);};',
    '});',
    'window.addEventListener("error",function(e){send("error",[e.message]);});',
    '})();',
    '</' + 'script>',
  ].join('\n');
}

/**
 * Build the sandboxed preview document for a tab, or null when the
 * language cannot run/preview here (honest — never faked).
 */
export function buildPreviewDoc(lang, content, token) {
  const code = String(content == null ? '' : content);
  const bridge = consoleBridge(token);
  if (lang === 'javascript') {
    return [
      '<!doctype html><html><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<style>body{font-family:system-ui,sans-serif;background:#0a0a10;color:#e5e7eb;padding:16px}</style>',
      bridge,
      '</head><body><div id="app"></div>',
      '<script>try{\n' + escapeScriptClose(code) + '\n}catch(e){console.error(e && e.message ? e.message : String(e));}</' + 'script>',
      '</body></html>',
    ].join('\n');
  }
  if (lang === 'html') {
    // Inject the bridge first so page scripts report to the console panel.
    if (/<head[^>]*>/i.test(code)) return code.replace(/<head[^>]*>/i, (m) => m + bridge);
    return bridge + '\n' + code;
  }
  if (lang === 'css') {
    return [
      '<!doctype html><html><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      bridge,
      '<style>' + code.replace(/<\/style/gi, '<\\/style') + '</style>',
      '</head><body>',
      '<main class="card"><h1>Forge CSS preview</h1>',
      '<p>Your stylesheet is applied to this sample page. ',
      'Style <code>.card</code>, <code>h1</code>, <code>p</code>, <code>button</code> and <code>a</code>.</p>',
      '<button type="button">Button</button> <a href="#">Link</a></main>',
      '</body></html>',
    ].join('\n');
  }
  return null;
}

export function canRun(lang) {
  return lang === 'javascript' || lang === 'html' || lang === 'css';
}

export const TEMPLATES = Object.freeze([
  {
    id: 'js-hello', name: 'hello', lang: 'javascript', label: 'JavaScript — hello + console',
    content: [
      '// Press the Run orb. Output lands in the console panel.',
      'const name = "Merlin";',
      'console.log("Hello,", name);',
      'for (let i = 1; i <= 3; i++) console.log("spark", i);',
      '',
      'document.getElementById("app").textContent = "The forge is lit.";',
      '',
    ].join('\n'),
  },
  {
    id: 'js-canvas', name: 'canvas', lang: 'javascript', label: 'JavaScript — canvas sparks',
    content: [
      '// A tiny canvas scene. Press Run, then watch the preview.',
      'const app = document.getElementById("app");',
      'const canvas = document.createElement("canvas");',
      'canvas.width = 320; canvas.height = 200;',
      'app.appendChild(canvas);',
      'const ctx = canvas.getContext("2d");',
      'ctx.fillStyle = "#0a0a10"; ctx.fillRect(0, 0, 320, 200);',
      'for (let i = 0; i < 60; i++) {',
      '  ctx.fillStyle = i % 3 ? "#fb923c" : "#f5c542";',
      '  ctx.beginPath();',
      '  ctx.arc(Math.random() * 320, Math.random() * 200, 2, 0, 7);',
      '  ctx.fill();',
      '}',
      'console.log("60 sparks drawn");',
      '',
    ].join('\n'),
  },
  {
    id: 'html-page', name: 'index', lang: 'html', label: 'HTML — starter page',
    content: [
      '<!doctype html>',
      '<html lang="en">',
      '<head>',
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      '  <title>My page</title>',
      '  <style>',
      '    body { font-family: system-ui, sans-serif; background: #0d0d1f; color: #f2f0ff; padding: 24px; }',
      '    h1 { color: #f5c542; }',
      '  </style>',
      '</head>',
      '<body>',
      '  <h1>Hello from the Forge</h1>',
      '  <p>Edit me, then press Preview.</p>',
      '  <script>console.log("page script ran");</' + 'script>',
      '</body>',
      '</html>',
      '',
    ].join('\n'),
  },
  {
    id: 'css-card', name: 'style', lang: 'css', label: 'CSS — card styles',
    content: [
      '/* Applied to the sample preview page when you press Preview. */',
      'body { background: #0d0d1f; color: #f2f0ff; font-family: system-ui, sans-serif; padding: 24px; }',
      '.card { border: 1px solid #d4a017; border-radius: 14px; padding: 20px; }',
      'h1 { color: #f5c542; }',
      'button { background: #d4a017; border: 0; border-radius: 999px; padding: 10px 18px; font-weight: 700; }',
      'a { color: #7dd3fc; }',
      '',
    ].join('\n'),
  },
  {
    id: 'json-data', name: 'data', lang: 'json', label: 'JSON — data file',
    content: [
      '{',
      '  "name": "Olympus",',
      '  "launch": "2027-12-11",',
      '  "realms": ["Earth 2", "Mars 2", "Blade Runner"],',
      '  "live": true',
      '}',
      '',
    ].join('\n'),
  },
  {
    id: 'md-notes', name: 'notes', lang: 'markdown', label: 'Markdown — notes',
    content: [
      '# Forge notes',
      '',
      'Write **bold**, *italic*, and `code` here.',
      '',
      '- First point',
      '- Second point',
      '',
      '> A quote worth keeping.',
      '',
    ].join('\n'),
  },
  {
    id: 'py-hello', name: 'hello', lang: 'python', label: 'Python — hello (edit only)',
    content: [
      '# Python cannot run in this browser forge yet — editing and',
      '# highlighting only, stated plainly instead of faked.',
      'name = "Merlin"',
      'print(f"Hello, {name}")',
      '',
    ].join('\n'),
  },
]);
