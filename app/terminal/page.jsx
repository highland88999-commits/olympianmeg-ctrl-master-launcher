'use client';

// Neon Shell terminal (Merlin, Dec 19 2026): wired properly to
// serve users' external projects. Honest browser sandbox — no
// server shell, no network. Import (files / folder / .zip) and
// export (.zip download) are the bridge to real projects; files
// persist in this browser. Run/preview execute only inside a
// sandboxed iframe. Opaque wrap plates (no ghost double text),
// circle orbs with labels beneath, input clear of the master orb.

import { useCallback, useEffect, useRef, useState } from 'react';
import engine from './engine.js';
import { terminalWrap, terminalWrapStyle } from '@/lib/terminal/wraps';

const { createState, runCommand, promptFor, serialize, deserialize, complete, listFiles, writeFile, resolvePath } = engine;

const THEMES = {
  neon: { fg: '#39ff14', accent: '#00f2ff', prompt: '#00f2ff' },
  amber: { fg: '#ffb000', accent: '#ff7b00', prompt: '#ffd23f' },
  ghost: { fg: '#c9d6e8', accent: '#8fa3c7', prompt: '#e8eefc' },
};

const MAX_FILES = 500;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024;
const BINARY_EXT = /\.(png|jpe?g|gif|webp|ico|mp3|mp4|wav|ogg|pdf|zip|gz|tar|exe|dll|so|dylib|woff2?|ttf|otf|glb|gltf|bin|class|jar)$/i;

const CSS = `
.ns-mono { font-family: ui-monospace, 'SF Mono', 'Cascadia Code', Menlo, Consolas, monospace; }
.ns-line { white-space: pre-wrap; word-break: break-word; line-height: 1.5; }
.ns-scroll::-webkit-scrollbar { width: 6px; }
.ns-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.18); border-radius: 6px; }
.ns-blink { animation: ns-blink 1.1s steps(2) infinite; }
@keyframes ns-blink { 50% { opacity: 0; } }
.ns-orb { transition: transform .12s ease, box-shadow .12s ease; }
.ns-orb:active { transform: scale(0.94); }
.ns-letter {
  background-size: cover; background-position: center;
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
`;

function Orb({ text, caption, onClick, tone = '#39ff14', wrapId, disabled }) {
  const wrap = wrapId ? terminalWrap(wrapId) : null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 72 }}>
      <button type="button" onClick={onClick} disabled={disabled} aria-label={caption || text}
        className="ns-orb"
        style={{
          width: 62, height: 62, borderRadius: '50%', cursor: disabled ? 'default' : 'pointer',
          border: `2px solid ${tone}`, color: '#eaffea', fontWeight: 800, fontSize: 12,
          backgroundColor: '#06130a',
          backgroundImage: wrap ? `linear-gradient(180deg, rgba(3,10,5,0.55), rgba(3,10,5,0.8)), url(${wrap.path})` : undefined,
          backgroundSize: 'cover', backgroundPosition: 'center',
          boxShadow: `0 0 12px ${tone}44`, opacity: disabled ? 0.45 : 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4,
          textShadow: '0 1px 3px #000',
        }}>{text}</button>
      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', textAlign: 'center', lineHeight: 1.15 }}>{caption}</span>
    </div>
  );
}

function loadState() {
  try {
    const raw = localStorage.getItem('neon-shell-state');
    if (raw) return deserialize(raw);
  } catch (e) { /* fresh shell */ }
  return createState();
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function markdownHtml(md) {
  const lines = escapeHtml(md).split('\n');
  const out = [];
  let inList = false;
  for (const raw of lines) {
    const line = raw
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>');
    if (/^#{1,3}\s/.test(line)) {
      if (inList) { out.push('</ul>'); inList = false; }
      const level = line.match(/^#+/)[0].length;
      out.push(`<h${level}>${line.replace(/^#+\s/, '')}</h${level}>`);
    } else if (/^\s*[-*]\s/.test(line)) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${line.replace(/^\s*[-*]\s/, '')}</li>`);
    } else if (line.trim() === '') {
      if (inList) { out.push('</ul>'); inList = false; }
    } else {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<p>${line}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  return out.join('\n');
}

const CONSOLE_BRIDGE = `<script>
(function(){
  function send(kind, args){
    try { parent.postMessage({ ns: 'neon-shell', kind: kind,
      text: Array.prototype.map.call(args, function(a){
        try { return typeof a === 'string' ? a : JSON.stringify(a); }
        catch(e){ return String(a); }
      }).join(' ') }, '*'); } catch(e){}
  }
  ['log','info','warn','error'].forEach(function(k){
    var orig = console[k];
    console[k] = function(){ send(k, arguments); if (orig) orig.apply(console, arguments); };
  });
  window.addEventListener('error', function(e){ send('error', [e.message || 'error']); });
})();
</` + 'script>';

function buildPreviewDoc(state, path) {
  const r = resolvePath(state, path);
  if (r.error || r.node.type !== 'file') return null;
  const content = r.node.content || '';
  const lower = path.toLowerCase();
  const dir = path.slice(0, path.lastIndexOf('/')) || '/';
  const sibling = (name) => {
    const s = resolvePath(state, (dir === '/' ? '' : dir) + '/' + name);
    return !s.error && s.node.type === 'file' ? (s.node.content || '') : null;
  };
  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    let html = content;
    html = html.replace(/<link[^>]+href=["']([^"']+\.css)["'][^>]*>/gi, (m, href) => {
      const css = sibling(href.replace(/^\.\//, ''));
      return css == null ? m : `<style>${css}</style>`;
    });
    html = html.replace(/<script[^>]+src=["']([^"']+\.js)["'][^>]*>\s*<\/script>/gi, (m, src) => {
      const js = sibling(src.replace(/^\.\//, ''));
      return js == null ? m : `<script>${js.replace(/<\/script/gi, '<\\/script')}</` + 'script>';
    });
    if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + CONSOLE_BRIDGE);
    else html = CONSOLE_BRIDGE + html;
    return html;
  }
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) {
    return `<!doctype html><html><head><meta charset="utf-8">${CONSOLE_BRIDGE}
<style>body{background:#050505;color:#39ff14;font-family:ui-monospace,monospace;padding:16px}</style></head>
<body><p>Running ${escapeHtml(path)} — output appears in the terminal.</p>
<script>try{ ${content.replace(/<\/script/gi, '<\\/script')} }catch(e){ console.error(e && e.message ? e.message : String(e)); }</` + 'script></body></html>';
  }
  if (lower.endsWith('.md')) {
    return `<!doctype html><html><head><meta charset="utf-8">
<style>body{background:#0a0f0a;color:#e8f5e8;font-family:system-ui,sans-serif;padding:20px;line-height:1.55}code{background:#132613;padding:1px 5px;border-radius:4px}</style></head>
<body>${markdownHtml(content)}</body></html>`;
  }
  if (lower.endsWith('.json')) {
    let pretty = content;
    try { pretty = JSON.stringify(JSON.parse(content), null, 2); } catch (e) { /* show raw */ }
    return `<!doctype html><html><head><meta charset="utf-8">
<style>body{background:#050505;color:#c9d6e8;font-family:ui-monospace,monospace;padding:16px;white-space:pre-wrap}</style></head>
<body>${escapeHtml(pretty)}</body></html>`;
  }
  return `<!doctype html><html><head><meta charset="utf-8">
<style>body{background:#050505;color:#e8f5e8;font-family:ui-monospace,monospace;padding:16px;white-space:pre-wrap}</style></head>
<body>${escapeHtml(content)}</body></html>`;
}

export default function TerminalPage() {
  const [theme, setTheme] = useState('neon');
  const [lines, setLines] = useState([]);
  const [input, setInput] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [editor, setEditor] = useState(null);
  const [preview, setPreview] = useState(null); // { path, doc }
  const [importOpen, setImportOpen] = useState(false);
  const [fx, setFx] = useState(null);
  const [ready, setReady] = useState(false);
  const [prompt, setPrompt] = useState('$');

  const shellRef = useRef(null);
  const histIdxRef = useRef(0);
  const termRef = useRef(null);
  const inputRef = useRef(null);
  const filesRef = useRef(null);
  const folderRef = useRef(null);
  const zipRef = useRef(null);
  const t = THEMES[theme] || THEMES.neon;

  const pushLines = useCallback((newLines) => {
    setLines((prev) => [...prev, ...newLines].slice(-600));
  }, []);

  const save = useCallback(() => {
    try {
      if (shellRef.current) localStorage.setItem('neon-shell-state', serialize(shellRef.current));
      return true;
    } catch (e) {
      pushLines([{ text: 'Could not save in this browser (storage full?). Export your project to keep it safe.', cls: 'warn' }]);
      return false;
    }
  }, [pushLines]);

  useEffect(() => {
    const s = loadState();
    shellRef.current = s;
    histIdxRef.current = s.history.length;
    setTheme(s.theme || 'neon');
    setPrompt(promptFor(s));
    setLines([
      { text: `NEON SHELL v${engine.VERSION} — your project console`, cls: 'accent' },
      { text: 'Browser sandbox: no server, no network. Import a project,', cls: 'dim' },
      { text: 'edit and run it here, export it back out. Type "help".', cls: 'dim' },
      { text: '', cls: '' },
    ]);
    setReady(true);
    const onMsg = (e) => {
      if (e.data && e.data.ns === 'neon-shell') {
        pushLines([{ text: `[sandbox] ${e.data.text}`, cls: e.data.kind === 'error' ? 'err' : e.data.kind === 'warn' ? 'warn' : 'ok' }]);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [pushLines]);

  useEffect(() => {
    const el = termRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const focusInput = () => { if (inputRef.current) inputRef.current.focus(); };

  const downloadBlob = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const doExport = useCallback(async (path) => {
    const s = shellRef.current;
    const listed = listFiles(s, path || s.cwd);
    if (listed.error) { pushLines([{ text: listed.error, cls: 'err' }]); return; }
    if (!listed.files.length) { pushLines([{ text: 'Nothing to export there yet.', cls: 'warn' }]); return; }
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const base = path && path !== '/' ? path.replace(/\/$/, '') : '';
      for (const f of listed.files) {
        const name = base && f.path.startsWith(base + '/') ? f.path.slice(base.length + 1) : f.path.replace(/^\//, '');
        zip.file(name, f.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const zipName = (base ? base.split('/').pop() : 'neon-shell-project') + '.zip';
      downloadBlob(blob, zipName);
      pushLines([{ text: `Exported ${listed.files.length} file(s) as ${zipName}.`, cls: 'ok' }]);
    } catch (e) {
      pushLines([{ text: 'Export failed: ' + (e.message || e), cls: 'err' }]);
    }
  }, [pushLines]);

  const doDownload = useCallback((path) => {
    const s = shellRef.current;
    const r = resolvePath(s, path);
    if (r.error || r.node.type !== 'file') { pushLines([{ text: r.error || 'Not a file', cls: 'err' }]); return; }
    downloadBlob(new Blob([r.node.content || ''], { type: 'text/plain;charset=utf-8' }), path.split('/').pop());
  }, [pushLines]);

  const openPreview = useCallback((path) => {
    const s = shellRef.current;
    const doc = buildPreviewDoc(s, path);
    if (doc == null) { pushLines([{ text: 'Cannot preview ' + path, cls: 'err' }]); return; }
    setPreview({ path, doc });
  }, [pushLines]);

  const exec = useCallback((raw) => {
    const s = shellRef.current;
    if (!s) return;
    pushLines([{ text: `${promptFor(s)} ${raw}`, cls: 'prompt' }]);
    const res = runCommand(s, raw);
    histIdxRef.current = s.history.length;
    const a = res.action;
    if (a) {
      if (a.type === 'clear') setLines([]);
      else if (a.type === 'edit') {
        const r = resolvePath(s, a.path);
        setEditor({ path: a.path, content: r.node && r.node.type === 'file' ? r.node.content || '' : '' });
      } else if (a.type === 'theme') setTheme(a.theme);
      else if (a.type === 'fx' && a.fx === 'matrix') setFx('matrix');
      else if (a.type === 'import') setImportOpen(true);
      else if (a.type === 'export') doExport(a.path);
      else if (a.type === 'download') doDownload(a.path);
      else if (a.type === 'run' || a.type === 'preview') openPreview(a.path);
    }
    if (!(a && a.type === 'clear')) pushLines(res.lines);
    setPrompt(promptFor(s));
    save();
  }, [pushLines, save, doExport, doDownload, openPreview]);

  const onKeyDown = (e) => {
    const s = shellRef.current;
    if (e.key === 'Enter') {
      exec(input);
      setInput('');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (!s) return;
      const c = complete(s, input);
      if (c.completed) setInput(c.completed);
      else if (c.candidates.length > 1) pushLines([{ text: c.candidates.join('   '), cls: 'dim' }]);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (s && histIdxRef.current > 0) {
        histIdxRef.current -= 1;
        setInput(s.history[histIdxRef.current] || '');
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (s) {
        if (histIdxRef.current < s.history.length - 1) {
          histIdxRef.current += 1;
          setInput(s.history[histIdxRef.current] || '');
        } else {
          histIdxRef.current = s.history.length;
          setInput('');
        }
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    } else if (e.key === 'c' && e.ctrlKey) {
      setInput('');
    }
  };

  const importEntries = useCallback(async (entries) => {
    // entries: [{ path, text }] already decoded; limits enforced here.
    const s = shellRef.current;
    let added = 0; let skipped = 0; let total = 0;
    for (const entry of entries) {
      const clean = entry.path.replace(/\\/g, '/').replace(/^(\.\/|\/)+/, '')
        .split('/').filter((seg) => seg && seg !== '.' && seg !== '..').join('/');
      if (!clean || BINARY_EXT.test(clean) || entry.text.includes('\0')) { skipped++; continue; }
      if (added >= MAX_FILES || entry.text.length > MAX_FILE_BYTES || total + entry.text.length > MAX_TOTAL_BYTES) {
        skipped++; continue;
      }
      const dest = (s.cwd === '/' ? '' : s.cwd) + '/' + clean;
      const w = writeFile(s, dest, entry.text);
      if (w.error) { skipped++; continue; }
      added++; total += entry.text.length;
    }
    pushLines([{
      text: `Imported ${added} text file(s) into ${s.cwd}` +
        (skipped ? `; skipped ${skipped} (binary, too big, or over the ${MAX_FILES}-file / 10 MB limit).` : '.'),
      cls: added ? 'ok' : 'warn',
    }]);
    if (added) pushLines([{ text: 'Type "tree" to see your project, "run <file>" to try it.', cls: 'dim' }]);
    save();
    setImportOpen(false);
    focusInput();
  }, [pushLines, save]);

  const onPickFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const entries = [];
    for (const f of files.slice(0, MAX_FILES + 50)) {
      if (/\.zip$/i.test(f.name)) {
        try {
          const JSZip = (await import('jszip')).default;
          const zip = await JSZip.loadAsync(f);
          const names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
          for (const name of names) entries.push({ path: name, text: await zip.files[name].async('string') });
        } catch (e) {
          pushLines([{ text: `Could not open ${f.name}: ${e.message || e}`, cls: 'err' }]);
        }
      } else {
        entries.push({ path: f.webkitRelativePath || f.name, text: await f.text() });
      }
    }
    importEntries(entries);
  };

  const saveEditor = () => {
    const s = shellRef.current;
    if (s && editor) {
      const w = writeFile(s, editor.path, editor.content);
      pushLines([{ text: w.error ? w.error : `saved ${editor.path}`, cls: w.error ? 'err' : 'ok' }]);
      save();
    }
    setEditor(null);
    focusInput();
  };

  const runOrb = () => {
    const s = shellRef.current;
    if (!s) return;
    for (const name of ['index.html', 'main.js', 'index.js', 'README.md']) {
      const r = resolvePath(s, name);
      if (!r.error && r.node.type === 'file') { exec(`run ${name}`); return; }
    }
    pushLines([{ text: 'Nothing runnable in this folder yet. Try "template web site", then cd site, then Run.', cls: 'warn' }]);
  };

  const toggleFullscreen = () => {
    setFullscreen((f) => !f);
    try {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    } catch (e) { /* CSS fill still applies */ }
  };

  const clsColor = (cls) => {
    switch (cls) {
      case 'err': return { color: '#ff6b6b' };
      case 'ok': return { color: t.fg };
      case 'info': case 'accent': return { color: t.accent };
      case 'warn': return { color: '#ffaa00' };
      case 'dim': return { color: 'rgba(255,255,255,0.55)' };
      case 'prompt': return { color: t.prompt, fontWeight: 700 };
      default: return { color: t.fg };
    }
  };

  const letterWrap = terminalWrap('term-letter-wrap');

  return (
    <div className="ns-mono" style={{
      minHeight: '100dvh', background: '#050805', color: t.fg, fontSize: 14,
      ...terminalWrapStyle('term-backdrop', 'linear-gradient(180deg, rgba(3,8,4,0.94), rgba(3,8,4,0.97))'),
    }}>
      <style>{CSS}</style>

      <header style={{
        padding: '14px 104px 14px 16px', borderBottom: `1px solid ${t.accent}44`,
        background: '#071008', ...terminalWrapStyle('term-frame-plate'),
      }}>
        <div className="ns-letter" style={{
          fontSize: 26, fontWeight: 900, letterSpacing: 1,
          backgroundImage: letterWrap ? `url(${letterWrap.path})` : undefined,
          backgroundColor: letterWrap ? undefined : 'transparent',
          color: letterWrap ? undefined : '#fff',
        }}>NEON SHELL</div>
        <div style={{ fontSize: 11, letterSpacing: 2, color: t.accent }}>
          v{engine.VERSION} • YOUR PROJECT CONSOLE • BROWSER SANDBOX
        </div>
      </header>

      <main style={{ maxWidth: 980, margin: '0 auto', padding: '14px 12px 130px' }}>
        <section style={{
          border: `1px solid ${t.accent}55`, borderRadius: 16, padding: '12px 14px',
          background: '#071008', marginBottom: 12, ...terminalWrapStyle('term-help-plate'),
        }}>
          <strong style={{ color: '#fff' }}>Bring your own project.</strong>{' '}
          <span style={{ color: 'rgba(255,255,255,0.82)' }}>
            Import files, a folder or a .zip, edit with <code>nano</code>, run JavaScript or preview
            a web page in the sandbox, then export it back out as a .zip. This is not a server
            shell — there is no network here, and files live in this browser only
            (up to {MAX_FILES} text files, 10 MB total).
          </span>
        </section>

        <div style={{
          ...(fullscreen ? { position: 'fixed', inset: 0, zIndex: 60, borderRadius: 0 } : {}),
          border: `1px solid ${t.accent}66`, borderRadius: 16, overflow: 'hidden',
          background: '#030603', display: 'flex', flexDirection: 'column',
          ...terminalWrapStyle('term-frame-plate', 'linear-gradient(180deg, rgba(2,6,3,0.96), rgba(2,6,3,0.98))'),
        }}>
          <div style={{
            padding: '8px 14px', borderBottom: `1px solid ${t.accent}33`, background: '#0a140b',
            display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11, color: 'rgba(255,255,255,0.6)',
          }}>
            <span>LOCAL SESSION — THIS BROWSER ONLY</span>
            <span style={{ color: t.accent }}>{prompt}</span>
          </div>

          <div ref={termRef} onClick={focusInput} className="ns-scroll"
            style={{ overflowY: 'auto', padding: 14, height: fullscreen ? 'calc(100dvh - 130px)' : '46dvh', cursor: 'text', background: '#030603' }}>
            {!ready && <div className="ns-line">booting…</div>}
            {lines.map((l, i) => (
              <div key={i} className="ns-line" style={clsColor(l.cls)}>{l.text || ' '}</div>
            ))}
            <div className="ns-line"><span className="ns-blink">▊</span></div>
          </div>

          <div style={{
            borderTop: `1px solid ${t.accent}44`, background: '#000', padding: '10px 100px 10px 14px',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ color: t.prompt, fontWeight: 700, flexShrink: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '38%' }}>{prompt}</span>
            <input ref={inputRef} value={input}
              onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown}
              style={{ flex: 1, minWidth: 0, background: 'transparent', border: 0, outline: 'none', color: t.fg, font: 'inherit', fontSize: 16 }}
              placeholder="type a command… (help)" autoComplete="off" autoCapitalize="off"
              spellCheck={false} aria-label="terminal input" />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 16 }}>
          <Orb text="Full" caption={fullscreen ? 'Exit full' : 'Fullscreen'} tone={t.accent} wrapId="term-full-orb" onClick={toggleFullscreen} />
          <Orb text="Help" caption="Commands" wrapId="term-help-plate" onClick={() => { exec('help'); focusInput(); }} />
          <Orb text="Import" caption="Files / zip" wrapId="term-import-orb" onClick={() => setImportOpen(true)} />
          <Orb text="Export" caption="Download zip" wrapId="term-export-orb" onClick={() => doExport(shellRef.current ? shellRef.current.cwd : '/')} />
          <Orb text="Run" caption="Run project" wrapId="term-run-orb" onClick={runOrb} />
          <Orb text="Tree" caption="See files" wrapId="term-project-plate" onClick={() => { exec('tree'); focusInput(); }} />
          <Orb text="Clear" caption="Clear screen" tone="#ffaa00" wrapId="term-clear-orb" onClick={() => { setLines([]); focusInput(); }} />
        </div>

        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 14, textAlign: 'center' }}>
          Files persist in this browser only. Export to keep a copy you own.
          Run/preview code executes in a sandboxed frame, never on a server.
        </p>
      </main>

      <input ref={filesRef} type="file" multiple hidden
        onChange={(e) => { onPickFiles(e.target.files); e.target.value = ''; }} />
      <input type="file" multiple hidden
        ref={(el) => { folderRef.current = el; if (el) el.webkitdirectory = true; }}
        onChange={(e) => { onPickFiles(e.target.files); e.target.value = ''; }} />
      <input ref={zipRef} type="file" accept=".zip,application/zip" hidden
        onChange={(e) => { onPickFiles(e.target.files); e.target.value = ''; }} />

      {importOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(2,6,3,0.94)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{
            border: `1px solid ${t.accent}66`, borderRadius: 18, padding: 20, background: '#071008',
            maxWidth: 420, width: '100%', textAlign: 'center', ...terminalWrapStyle('term-project-plate'),
          }}>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: 18, marginBottom: 6 }}>Import your project</div>
            <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13 }}>
              Text files only, up to {MAX_FILES} files / 10 MB. They land in the current folder
              and stay in this browser.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 14 }}>
              <Orb text="Files" caption="Pick files" wrapId="term-import-orb" onClick={() => filesRef.current?.click()} />
              <Orb text="Folder" caption="Whole folder" wrapId="term-project-plate" onClick={() => folderRef.current?.click()} />
              <Orb text="Zip" caption="Project .zip" wrapId="term-export-orb" onClick={() => zipRef.current?.click()} />
              <Orb text="Close" caption="Not now" tone="#ffaa00" wrapId="term-clear-orb" onClick={() => setImportOpen(false)} />
            </div>
          </div>
        </div>
      )}

      {editor && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', flexDirection: 'column', background: '#040a05', ...terminalWrapStyle('term-editor-plate', 'linear-gradient(180deg, rgba(3,8,4,0.97), rgba(3,8,4,0.99))') }}>
          <div style={{ padding: '10px 100px 10px 14px', borderBottom: `1px solid ${t.accent}44`, background: '#0a140b', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: t.accent, fontWeight: 800, letterSpacing: 1, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              NANO: {editor.path}
            </span>
            <Orb text="Save" caption="Save file" wrapId="term-run-orb" onClick={saveEditor} />
            <Orb text="Close" caption="Discard" tone="#ffaa00" wrapId="term-clear-orb" onClick={() => { setEditor(null); focusInput(); }} />
          </div>
          <textarea value={editor.content}
            onChange={(e) => setEditor({ ...editor, content: e.target.value })}
            className="ns-scroll ns-mono"
            style={{ flex: 1, background: '#030603', color: t.fg, border: 0, outline: 'none', padding: 16, fontSize: 15, resize: 'none' }}
            spellCheck={false} autoFocus aria-label="file editor" />
        </div>
      )}

      {preview && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', flexDirection: 'column', background: '#040a05', ...terminalWrapStyle('term-preview-plate', 'linear-gradient(180deg, rgba(3,8,4,0.97), rgba(3,8,4,0.99))') }}>
          <div style={{ padding: '10px 100px 10px 14px', borderBottom: `1px solid ${t.accent}44`, background: '#0a140b', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: t.accent, fontWeight: 800, letterSpacing: 1, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              SANDBOX: {preview.path}
            </span>
            <Orb text="Close" caption="Back" tone="#ffaa00" wrapId="term-clear-orb" onClick={() => { setPreview(null); focusInput(); }} />
          </div>
          <iframe title={`Sandbox preview of ${preview.path}`} sandbox="allow-scripts"
            srcDoc={preview.doc} style={{ flex: 1, border: 0, background: '#fff', width: '100%' }} />
          <p style={{ margin: 0, padding: '8px 14px', fontSize: 11, color: 'rgba(255,255,255,0.55)', background: '#0a140b' }}>
            Sandboxed frame: this code cannot reach your Olympus account or files. Console output lands in the terminal.
          </p>
        </div>
      )}

      {fx === 'matrix' && <MatrixFx color={t.fg} onClose={() => { setFx(null); focusInput(); }} />}
    </div>
  );
}

function MatrixFx({ color, onClose }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let w; let h; let cols; let drops;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      cols = Math.floor(w / 18);
      drops = Array(cols).fill(0).map(() => Math.random() * -50);
    };
    resize();
    window.addEventListener('resize', resize);
    const glyphs = 'アイカサタナハマヤラワ0123456789$#@%&';
    let raf;
    const tick = () => {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.font = '16px monospace';
      for (let i = 0; i < cols; i++) {
        const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        ctx.fillText(ch, i * 18, drops[i] * 18);
        if (drops[i] * 18 > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [color]);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 80 }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', top: 14, right: 100 }}>
        <Orb text="Exit" caption="Exit stream" tone={color} wrapId="term-clear-orb" onClick={onClose} />
      </div>
    </div>
  );
}
