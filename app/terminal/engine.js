// app/terminal/engine.js
// NEON SHELL — pure command engine. No DOM, no network, no side effects.
// Shared by the /terminal console and the /holoframe monitor shells.
// CommonJS so Node headless tests can require() it directly.

'use strict';

const VERSION = '4.0.0';
const HOST = 'neon-shell';

const BOOT_FS = () => ({
  type: 'dir',
  children: {
    'README.md': {
      type: 'file',
      content: [
        '# NEON SHELL',
        '',
        'A pocket console for your own projects. Everything here lives',
        'in this browser only — no server shell, no network.',
        'Import a project (files, folder or .zip), edit it, run it in',
        'the sandbox preview, then export it back out as a .zip.',
        'Type `help` to see what you can do.',
        '',
        'Try: `help`, `template web my-site`, `run my-site/index.html`,',
        '`tree`, `project`, `export`.',
      ].join('\n'),
    },
    'docs': {
      type: 'dir',
      children: {
        'commands.txt': {
          type: 'file',
          content: [
            'COMMAND REFERENCE',
            '=================',
            'help                 show this reference',
            'ls [path]            list directory contents',
            'cd <dir>             change directory (.., /, ~ supported)',
            'pwd                  print working directory',
            'cat <file>           print file contents',
            'echo <text> [> f]    print text, or write it to a file',
            'touch <file>         create an empty file',
            'mkdir <dir>          create a directory',
            'rm [-r] <path>       delete a file (dirs need -r)',
            'nano <file>          open the file editor',
            'clear                clear the screen',
            'history              show command history',
            'whoami               who is logged in',
            'date                 current date and time',
            'neofetch             system summary card',
            'matrix               falling-code visual (fx)',
            'hack                 dramatic fake hack sequence (fx)',
            'theme <name>         neon | amber | ghost',
            'about                about this console',
            'cp [-r] <a> <b>      copy a file (dirs need -r)',
            'mv <a> <b>           move or rename',
            'tree [path]          show the whole folder tree',
            'find [text]          find files by name',
            'grep <text> [path]   search inside files',
            'head/tail [-n N] <f> first / last lines of a file',
            'wc <file>            lines, words, bytes',
            'echo <text> >> <f>   add a line to a file',
            'json check <file>    is this valid JSON?',
            'json format <file>   pretty-print a JSON file in place',
            'template <name> [d]  start a project: web | js | notes',
            'project              summary of everything stored here',
            'run <file>           run JS / preview HTML in the sandbox',
            'preview <file>       preview HTML or Markdown',
            'import               bring in files, a folder or a .zip',
            'export [path]        download a folder as a .zip',
            'download <file>      download one file',
            'sudo <cmd>           do not.',
          ].join('\n'),
        },
        'about.txt': {
          type: 'file',
          content: [
            'NEON SHELL v' + VERSION,
            'A self-contained console for the master launcher.',
            'No cloud. No accounts. No telemetry. Just a shell.',
          ].join('\n'),
        },
      },
    },
    'secrets.txt': {
      type: 'file',
      content: 'The real treasure was the commands you typed along the way.',
    },
  },
});

function createState() {
  return {
    user: 'guest',
    host: HOST,
    cwd: '/',
    history: [],
    theme: 'neon',
    fs: BOOT_FS(),
  };
}

function splitPath(p) {
  return String(p).split('/').filter(Boolean);
}

// Quote-aware tokenizer: echo "hello world" > out.txt
function tokenize(input) {
  const tokens = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur) { tokens.push(cur); cur = ''; }
    } else {
      cur += ch;
    }
  }
  if (cur) tokens.push(cur);
  return tokens;
}

// Resolve a path against state.cwd. Returns { node, path } or { error }.
function resolvePath(state, input) {
  const raw = input == null || input === '' ? '.' : String(input);
  let p = raw;
  if (p.startsWith('~')) p = '/' + p.slice(1);
  const abs = p.startsWith('/')
    ? p
    : (state.cwd === '/' ? '/' + p : state.cwd + '/' + p);
  const parts = [];
  for (const seg of splitPath(abs)) {
    if (seg === '.' || seg === '') continue;
    else if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  let node = state.fs;
  for (const seg of parts) {
    if (!node || node.type !== 'dir' || !node.children || !node.children[seg]) {
      return { error: 'No such file or directory: ' + raw };
    }
    node = node.children[seg];
  }
  return { node, path: '/' + parts.join('/') };
}

// Resolve the parent dir of a path for creation commands.
function resolveParent(state, input) {
  const raw = String(input);
  let p = raw;
  if (p.startsWith('~')) p = '/' + p.slice(1);
  const abs = p.startsWith('/')
    ? p
    : (state.cwd === '/' ? '/' + p : state.cwd + '/' + p);
  const parts = [];
  for (const seg of splitPath(abs)) {
    if (seg === '.' || seg === '') continue;
    else if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  if (parts.length === 0) return { error: 'Invalid path: ' + raw };
  const name = parts.pop();
  if (!name || name === '.' || name === '..' || /[\0\\]/.test(name)) return { error: 'Invalid name: ' + name };
  let node = state.fs;
  for (const seg of parts) {
    if (!node || node.type !== 'dir' || !node.children[seg]) {
      return { error: 'No such file or directory: ' + raw };
    }
    node = node.children[seg];
    if (node.type !== 'dir') return { error: 'Not a directory: ' + raw };
  }
  return { parent: node, name, path: '/' + [...parts, name].join('/') };
}

function line(text, cls) {
  return { text: String(text), cls: cls || '' };
}

function lsLines(node) {
  const names = Object.keys(node.children || {}).sort((a, b) => {
    const ta = node.children[a].type === 'dir' ? 0 : 1;
    const tb = node.children[b].type === 'dir' ? 0 : 1;
    return ta - tb || a.localeCompare(b);
  });
  if (names.length === 0) return [line('(empty)', 'dim')];
  return names.map((n) => {
    const child = node.children[n];
    const isDir = child.type === 'dir';
    const size = isDir
      ? Object.keys(child.children || {}).length + ' items'
      : (child.content || '').length + ' B';
    return line((isDir ? '[DIR]  ' : '[FILE] ') + n + '   ' + size, isDir ? 'info' : '');
  });
}

function neofetchLines(state) {
  const art = [
    '   .-""""-.',
    '  / .--. \\      NEON SHELL',
    ' | (o)(o) |     ──────────',
    '  \\  --  /      user: ' + state.user + '@' + state.host,
    '   |    |       shell: neon-sh ' + VERSION,
    '  /|    |\\      theme: ' + state.theme,
    ' (_/    \\_)     storage: this device only',
  ];
  return art.map((a) => line(a, 'info'));
}

const HACK_LINES = [
  '> establishing secure channel ............ OK',
  '> spoofing MAC address ................... OK',
  '> bypassing firewall ..................... OK',
  '> injecting payload ...................... OK',
  '> escalating privileges .................. OK',
  '> downloading the entire internet ........ 12%',
  '> downloading the entire internet ........ 87%',
  '> just kidding. nothing happened.',
  '> this console phones home to absolutely no one.',
];


// ---------- project helpers (external-project bridge) ----------
function cloneNode(node) { return JSON.parse(JSON.stringify(node)); }

function walkFiles(node, base, out) {
  out = out || [];
  if (!node) return out;
  if (node.type === 'file') { out.push({ path: base, content: node.content || '' }); return out; }
  for (const name of Object.keys(node.children || {}).sort()) {
    walkFiles(node.children[name], (base === '/' ? '' : base) + '/' + name, out);
  }
  return out;
}

function listFiles(state, rootPath) {
  const r = resolvePath(state, rootPath || '/');
  if (r.error) return { error: r.error };
  if (r.node.type === 'file') return { files: [{ path: r.path, content: r.node.content || '' }] };
  return { files: walkFiles(r.node, r.path) };
}

function projectStats(state) {
  const files = walkFiles(state.fs, '/');
  let dirs = 0;
  (function count(node) {
    if (!node || node.type !== 'dir') return;
    dirs++;
    Object.values(node.children || {}).forEach(count);
  })(state.fs);
  const bytes = files.reduce((a, f) => a + f.content.length, 0);
  return { files: files.length, dirs: Math.max(0, dirs - 1), bytes };
}

// Create every missing folder along an absolute-ish path. Returns node or {error}.
function ensureDir(state, input) {
  const raw = String(input || '/');
  let p = raw.startsWith('~') ? '/' + raw.slice(1) : raw;
  const abs = p.startsWith('/') ? p : (state.cwd === '/' ? '/' + p : state.cwd + '/' + p);
  const parts = [];
  for (const seg of splitPath(abs)) {
    if (seg === '.') continue;
    else if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  let node = state.fs;
  for (const seg of parts) {
    if (!node.children[seg]) node.children[seg] = { type: 'dir', children: {} };
    node = node.children[seg];
    if (node.type !== 'dir') return { error: 'Not a directory: ' + raw };
  }
  return { node, path: '/' + parts.join('/') };
}

function writeFile(state, input, content) {
  const rp = resolveParent(state, input);
  if (rp.error) {
    // Parent folders may not exist yet (imported nested paths): create them.
    const slash = String(input).lastIndexOf('/');
    if (slash > 0) {
      const made = ensureDir(state, String(input).slice(0, slash));
      if (!made.error) return writeFile(state, input, content);
    }
    return rp;
  }
  if (rp.parent.children[rp.name] && rp.parent.children[rp.name].type === 'dir') {
    return { error: 'Is a directory: ' + input };
  }
  rp.parent.children[rp.name] = { type: 'file', content: String(content == null ? '' : content) };
  return { path: rp.path };
}

const TEMPLATES = {
  web: {
    label: 'A small web page (HTML + CSS + JS)',
    files: {
      'index.html': '<!doctype html>\n<html>\n<head><meta charset="utf-8"><title>My page</title>\n<link rel="stylesheet" href="style.css"></head>\n<body>\n<h1>Hello from my project</h1>\n<p>Edit me with: nano index.html</p>\n<button id="go">Tap me</button>\n<script src="main.js"></script>\n</body>\n</html>\n',
      'style.css': 'body { font-family: system-ui, sans-serif; margin: 2rem; background: #0a0a12; color: #e8eefc; }\nbutton { padding: 0.6rem 1.2rem; border-radius: 999px; border: 0; background: #39ff14; font-weight: 700; }\n',
      'main.js': "document.getElementById('go').addEventListener('click', () => {\n  console.log('Button tapped');\n  alert('It works');\n});\n",
      'README.md': '# My web project\n\nRun it in the terminal with: run index.html\nExport it any time with: export\n',
    },
  },
  js: {
    label: 'A JavaScript scratch project',
    files: {
      'main.js': "// Run me with: run main.js\nconst names = ['Ada', 'Grace', 'Alan'];\nfor (const n of names) console.log('Hello, ' + n);\nconsole.log('Done:', names.length, 'greetings');\n",
      'data.json': '{\n  "project": "my-js-project",\n  "version": 1\n}\n',
      'README.md': '# My JS project\n\nRun main.js from the terminal. Check data.json with: json check data.json\n',
    },
  },
  notes: {
    label: 'Notes and writing',
    files: {
      'notes.md': '# My notes\n\nWrite here. Preview with: preview notes.md\n\n- First thought\n- Second thought\n',
      'ideas.txt': 'Ideas go here, one per line.\n',
    },
  },
};

function applyTemplate(state, name, dir) {
  const tpl = TEMPLATES[name];
  if (!tpl) return { error: 'Unknown template: ' + name + ' (web | js | notes)' };
  const made = ensureDir(state, dir || name);
  if (made.error) return made;
  for (const [file, content] of Object.entries(tpl.files)) {
    const w = writeFile(state, (made.path === '/' ? '' : made.path) + '/' + file, content);
    if (w.error) return w;
  }
  return { path: made.path, files: Object.keys(tpl.files) };
}

const COMMANDS = ['help','ls','cd','pwd','cat','echo','touch','mkdir','rm','cp','mv','tree','find','grep','head','tail','wc','nano','edit','clear','history','whoami','date','neofetch','matrix','hack','theme','about','json','template','project','run','preview','import','export','download','sudo','exit'];

// Tab completion: complete the command word, or a path in the last word.
function complete(state, input) {
  const raw = String(input || '');
  const endsSpace = /\s$/.test(raw);
  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length === 0 || (words.length === 1 && !endsSpace)) {
    const prefix = words[0] || '';
    const hits = COMMANDS.filter((c) => c.startsWith(prefix.toLowerCase()));
    return { candidates: hits, completed: hits.length === 1 ? hits[0] + ' ' : null };
  }
  const last = endsSpace ? '' : words[words.length - 1];
  const slash = last.lastIndexOf('/');
  const dirPart = slash >= 0 ? last.slice(0, slash + 1) : '';
  const namePart = slash >= 0 ? last.slice(slash + 1) : last;
  const r = resolvePath(state, dirPart || '.');
  if (r.error || r.node.type !== 'dir') return { candidates: [], completed: null };
  const hits = Object.keys(r.node.children || {})
    .filter((n) => n.startsWith(namePart))
    .sort()
    .map((n) => dirPart + n + (r.node.children[n].type === 'dir' ? '/' : ''));
  let completed = null;
  if (hits.length === 1) {
    completed = (endsSpace ? raw : raw.slice(0, raw.length - last.length)) + hits[0];
  }
  return { candidates: hits, completed };
}

function treeLines(node, prefix, out) {
  const names = Object.keys(node.children || {}).sort((a, b) => {
    const ta = node.children[a].type === 'dir' ? 0 : 1;
    const tb = node.children[b].type === 'dir' ? 0 : 1;
    return ta - tb || a.localeCompare(b);
  });
  names.forEach((name, i) => {
    const last = i === names.length - 1;
    const child = node.children[name];
    out.push(line(prefix + (last ? '└── ' : '├── ') + name + (child.type === 'dir' ? '/' : ''), child.type === 'dir' ? 'info' : ''));
    if (child.type === 'dir') treeLines(child, prefix + (last ? '    ' : '│   '), out);
  });
  return out;
}

function runCommand(state, rawInput) {
  const raw = String(rawInput == null ? '' : rawInput).trim();
  const out = { lines: [], action: null };
  if (!raw) return out;
  state.history.push(raw);

  const tokens = tokenize(raw);
  const cmd = (tokens[0] || '').toLowerCase();
  const args = tokens.slice(1);

  const ok = (t, c) => out.lines.push(line(t, c || ''));
  const err = (t) => out.lines.push(line(t, 'err'));

  switch (cmd) {
    case 'help':
      ok('Your project, in plain words:', 'info');
      ok('  import            bring in files, a folder or a .zip');
      ok('  export [folder]   download a folder as a .zip');
      ok('  template web site start a new project from a template');
      ok('  run <file>        run JavaScript / preview a web page');
      ok('  preview <file>    preview HTML or Markdown');
      ok('  project           what is stored here, and how big');
      ok('Files:', 'info');
      ok('  ls  cd  pwd  cat  tree  find  grep  head  tail  wc');
      ok('  touch  mkdir  cp  mv  rm  echo text > file  echo text >> file');
      ok('  nano <file>       edit a file    json check/format <file>');
      ok('Shell:', 'info');
      ok('  clear  history  whoami  date  theme neon|amber|ghost  about');
      ok('Tab completes commands and file names. Up/down = history.', 'dim');
      ok('This is a browser sandbox: no server, no network. Import and', 'dim');
      ok('export are the bridge to your real projects.', 'dim');
      break;

    case 'ls': {
      const target = args[0] || '.';
      const r = resolvePath(state, target);
      if (r.error) { err(r.error); break; }
      if (r.node.type === 'file') { ok(r.path.split('/').pop(), ''); break; }
      out.lines.push(...lsLines(r.node));
      break;
    }

    case 'cd': {
      const target = args[0] || '/';
      const r = resolvePath(state, target);
      if (r.error) { err(r.error); break; }
      if (r.node.type !== 'dir') { err('Not a directory: ' + target); break; }
      state.cwd = r.path;
      break;
    }

    case 'pwd':
      ok(state.cwd);
      break;

    case 'cat': {
      if (!args[0]) { err('Usage: cat <file>'); break; }
      const r = resolvePath(state, args[0]);
      if (r.error) { err(r.error); break; }
      if (r.node.type !== 'file') { err('Is a directory: ' + args[0]); break; }
      (r.node.content || '').split('\n').forEach((l) => ok(l));
      break;
    }

    case 'echo': {
      const append = args.indexOf('>>');
      const redir = append !== -1 ? append : args.indexOf('>');
      if (redir !== -1) {
        const dest = args[redir + 1];
        if (!dest) { err('Usage: echo <text> > <file>'); break; }
        const text = args.slice(0, redir).join(' ');
        const rp = resolveParent(state, dest);
        if (rp.error) { err(rp.error); break; }
        if (rp.parent.children[rp.name] && rp.parent.children[rp.name].type === 'dir') {
          err('Is a directory: ' + dest); break;
        }
        const prev = append !== -1 && rp.parent.children[rp.name] ? (rp.parent.children[rp.name].content || '') : '';
        rp.parent.children[rp.name] = { type: 'file', content: prev + text + '\n' };
      } else {
        ok(args.join(' '));
      }
      break;
    }

    case 'touch': {
      if (!args[0]) { err('Usage: touch <file>'); break; }
      const rp = resolveParent(state, args[0]);
      if (rp.error) { err(rp.error); break; }
      if (!rp.parent.children[rp.name]) {
        rp.parent.children[rp.name] = { type: 'file', content: '' };
      }
      break;
    }

    case 'mkdir': {
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) { err('Usage: mkdir [-p] <dir>'); break; }
      if (args.includes('-p')) {
        const made = ensureDir(state, target);
        if (made.error) err(made.error); else ok('created ' + made.path, 'ok');
        break;
      }
      args[0] = target;
      const rp = resolveParent(state, args[0]);
      if (rp.error) { err(rp.error); break; }
      if (rp.parent.children[rp.name]) { err('Already exists: ' + args[0]); break; }
      rp.parent.children[rp.name] = { type: 'dir', children: {} };
      ok('created ' + rp.path, 'ok');
      break;
    }

    case 'rm': {
      const flags = args.filter((a) => a.startsWith('-'));
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) { err('Usage: rm [-r] <path>'); break; }
      const rp = resolveParent(state, target);
      if (rp.error) { err(rp.error); break; }
      const node = rp.parent.children[rp.name];
      if (!node) { err('No such file or directory: ' + target); break; }
      if (rp.path === '/') { err('Cannot remove the root folder'); break; }
      if (node.type === 'dir' && !flags.includes('-r')) {
        err('Is a directory (use rm -r): ' + target); break;
      }
      delete rp.parent.children[rp.name];
      ok('removed ' + target, 'ok');
      break;
    }

    case 'nano':
    case 'edit': {
      if (!args[0]) { err('Usage: nano <file>'); break; }
      const rp = resolveParent(state, args[0]);
      if (rp.error) { err(rp.error); break; }
      const existing = rp.parent.children[rp.name];
      if (existing && existing.type === 'dir') { err('Is a directory: ' + args[0]); break; }
      if (!existing) rp.parent.children[rp.name] = { type: 'file', content: '' };
      out.action = { type: 'edit', path: rp.path };
      ok('Opening editor: ' + rp.path, 'info');
      break;
    }


    case 'cp':
    case 'mv': {
      const flags = args.filter((a) => a.startsWith('-'));
      const paths = args.filter((a) => !a.startsWith('-'));
      if (paths.length < 2) { err('Usage: ' + cmd + (cmd === 'cp' ? ' [-r]' : '') + ' <from> <to>'); break; }
      const src = resolvePath(state, paths[0]);
      if (src.error) { err(src.error); break; }
      if (cmd === 'cp' && src.node.type === 'dir' && !flags.includes('-r')) {
        err('Is a directory (use cp -r): ' + paths[0]); break;
      }
      if (src.path === '/') { err('Cannot ' + cmd + ' the root folder'); break; }
      let dest = paths[1];
      const destNode = resolvePath(state, dest);
      if (!destNode.error && destNode.node.type === 'dir') {
        dest = (destNode.path === '/' ? '' : destNode.path) + '/' + src.path.split('/').pop();
      }
      const rp = resolveParent(state, dest);
      if (rp.error) { err(rp.error); break; }
      if (rp.path === src.path || rp.path.startsWith(src.path + '/')) {
        err('Cannot ' + cmd + ' a folder into itself'); break;
      }
      rp.parent.children[rp.name] = cloneNode(src.node);
      if (cmd === 'mv') {
        const sp = resolveParent(state, src.path);
        if (!sp.error) delete sp.parent.children[sp.name];
      }
      ok((cmd === 'cp' ? 'copied ' : 'moved ') + src.path + ' -> ' + rp.path, 'ok');
      break;
    }

    case 'tree': {
      const r = resolvePath(state, args[0] || '.');
      if (r.error) { err(r.error); break; }
      if (r.node.type === 'file') { ok(r.path); break; }
      ok(r.path === '/' ? '/' : r.path, 'info');
      out.lines.push(...treeLines(r.node, '', []));
      const st = projectStats(state);
      ok(st.dirs + ' folders, ' + st.files + ' files stored here', 'dim');
      break;
    }

    case 'find': {
      const needle = (args[0] || '').toLowerCase();
      const hits = walkFiles(state.fs, '/').filter((f) => !needle || f.path.toLowerCase().includes(needle));
      if (!hits.length) ok('No files match.', 'dim');
      hits.slice(0, 200).forEach((f) => ok(f.path));
      if (hits.length > 200) ok('…and ' + (hits.length - 200) + ' more', 'dim');
      break;
    }

    case 'grep': {
      if (!args[0]) { err('Usage: grep <text> [path]'); break; }
      const needle = args[0].toLowerCase();
      const listed = listFiles(state, args[1] || '/');
      if (listed.error) { err(listed.error); break; }
      let hits = 0;
      for (const f of listed.files) {
        f.content.split('\n').forEach((text, i) => {
          if (text.toLowerCase().includes(needle) && hits < 100) {
            ok(f.path + ':' + (i + 1) + ': ' + text.trim().slice(0, 160));
            hits++;
          }
        });
      }
      if (!hits) ok('No matches for "' + args[0] + '".', 'dim');
      break;
    }

    case 'head':
    case 'tail': {
      let n = 10;
      const rest = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n' && args[i + 1]) { n = Math.max(0, parseInt(args[i + 1], 10) || 0); i++; }
        else rest.push(args[i]);
      }
      if (!rest[0]) { err('Usage: ' + cmd + ' [-n N] <file>'); break; }
      const r = resolvePath(state, rest[0]);
      if (r.error) { err(r.error); break; }
      if (r.node.type !== 'file') { err('Is a directory: ' + rest[0]); break; }
      const all = (r.node.content || '').split('\n');
      (cmd === 'head' ? all.slice(0, n) : all.slice(-n)).forEach((l) => ok(l));
      break;
    }

    case 'wc': {
      if (!args[0]) { err('Usage: wc <file>'); break; }
      const r = resolvePath(state, args[0]);
      if (r.error) { err(r.error); break; }
      if (r.node.type !== 'file') { err('Is a directory: ' + args[0]); break; }
      const c = r.node.content || '';
      const linesN = c === '' ? 0 : c.split('\n').length - (c.endsWith('\n') ? 1 : 0);
      const words = c.trim() === '' ? 0 : c.trim().split(/\s+/).length;
      ok(linesN + ' lines, ' + words + ' words, ' + c.length + ' bytes  ' + r.path);
      break;
    }

    case 'json': {
      const sub = (args[0] || '').toLowerCase();
      if (!['check', 'format'].includes(sub) || !args[1]) { err('Usage: json check|format <file>'); break; }
      const r = resolvePath(state, args[1]);
      if (r.error) { err(r.error); break; }
      if (r.node.type !== 'file') { err('Is a directory: ' + args[1]); break; }
      try {
        const parsed = JSON.parse(r.node.content || '');
        if (sub === 'format') {
          r.node.content = JSON.stringify(parsed, null, 2) + '\n';
          ok('Formatted ' + r.path + ' (valid JSON).', 'ok');
        } else ok(r.path + ' is valid JSON.', 'ok');
      } catch (e) {
        err(r.path + ' is not valid JSON: ' + e.message);
      }
      break;
    }

    case 'template': {
      if (!args[0] || args[0] === 'list') {
        ok('Templates:', 'info');
        Object.entries(TEMPLATES).forEach(([name, t]) => ok('  template ' + name + ' [folder]  — ' + t.label));
        break;
      }
      const made = applyTemplate(state, args[0].toLowerCase(), args[1]);
      if (made.error) { err(made.error); break; }
      ok('Created ' + made.path + '/ with ' + made.files.join(', '), 'ok');
      ok('Next: cd ' + made.path.split('/').pop() + '  then  ls', 'dim');
      break;
    }

    case 'project': {
      const st = projectStats(state);
      ok('Stored in this browser: ' + st.files + ' files, ' + st.dirs + ' folders, ' +
        (st.bytes < 1024 ? st.bytes + ' B' : (st.bytes / 1024).toFixed(1) + ' KB') + ' of text.', 'info');
      ok('Import brings a project in; export downloads it as a .zip.', 'dim');
      ok('Nothing here is sent to a server.', 'dim');
      break;
    }

    case 'run':
    case 'preview': {
      if (!args[0]) { err('Usage: ' + cmd + ' <file>'); break; }
      const r = resolvePath(state, args[0]);
      if (r.error) { err(r.error); break; }
      if (r.node.type !== 'file') { err('Is a directory: ' + args[0]); break; }
      out.action = { type: cmd, path: r.path };
      ok((cmd === 'run' ? 'Running ' : 'Previewing ') + r.path + ' in the sandbox…', 'info');
      break;
    }

    case 'import':
      out.action = { type: 'import' };
      ok('Pick files, a folder or a .zip to bring in.', 'info');
      break;

    case 'export': {
      const r = resolvePath(state, args[0] || '.');
      if (r.error) { err(r.error); break; }
      out.action = { type: 'export', path: r.path };
      ok('Preparing ' + r.path + ' as a .zip download…', 'info');
      break;
    }

    case 'download': {
      if (!args[0]) { err('Usage: download <file>'); break; }
      const r = resolvePath(state, args[0]);
      if (r.error) { err(r.error); break; }
      if (r.node.type !== 'file') { err('Is a directory (use export): ' + args[0]); break; }
      out.action = { type: 'download', path: r.path };
      ok('Downloading ' + r.path + '…', 'info');
      break;
    }

    case 'clear':
      out.action = { type: 'clear' };
      break;

    case 'history':
      state.history.forEach((h, i) => ok('  ' + (i + 1) + '  ' + h, 'dim'));
      break;

    case 'whoami':
      ok(state.user);
      break;

    case 'date':
      ok(new Date().toString());
      break;

    case 'neofetch':
      out.lines.push(...neofetchLines(state));
      break;

    case 'matrix':
      out.action = { type: 'fx', fx: 'matrix' };
      ok('Entering the stream... (close to exit)', 'ok');
      break;

    case 'hack':
      out.action = { type: 'fx', fx: 'hack' };
      HACK_LINES.forEach((l) => ok(l, l.startsWith('> just') || l.startsWith('> this') ? 'warn' : 'ok'));
      break;

    case 'theme': {
      const t = (args[0] || '').toLowerCase();
      if (!['neon', 'amber', 'ghost'].includes(t)) {
        err('Usage: theme <neon|amber|ghost>');
        break;
      }
      state.theme = t;
      out.action = { type: 'theme', theme: t };
      ok('theme: ' + t, 'ok');
      break;
    }

    case 'about':
      ok('NEON SHELL v' + VERSION + ' — a pocket console.', 'info');
      ok('A browser sandbox for your own projects: import, edit, run,', 'dim');
      ok('export. No server shell, no network. Files stay in this browser.', 'dim');
      break;

    case 'sudo':
      err('nice try.');
      break;

    case 'exit':
    case 'quit':
    case 'logout':
      ok('There is no escape. (This is a joke. Close the tab.)', 'warn');
      break;

    default:
      err("command not found: " + tokens[0] + "  (try 'help')");
  }

  return out;
}

function promptFor(state) {
  const where = state.user + '@' + state.host + ':' + (state.cwd === '/' ? '~' : state.cwd);
  return where + '$';
}

function serialize(state) {
  return JSON.stringify({ fs: state.fs, history: state.history, theme: state.theme, cwd: state.cwd });
}

function deserialize(json) {
  const data = JSON.parse(json);
  const s = createState();
  if (data && data.fs && data.fs.type === 'dir') s.fs = data.fs;
  if (Array.isArray(data.history)) s.history = data.history.slice(-200);
  if (['neon', 'amber', 'ghost'].includes(data.theme)) s.theme = data.theme;
  if (typeof data.cwd === 'string') {
    const r = resolvePath(s, data.cwd);
    if (!r.error && r.node.type === 'dir') s.cwd = r.path;
  }
  return s;
}

module.exports = {
  VERSION,
  createState,
  tokenize,
  resolvePath,
  resolveParent,
  runCommand,
  promptFor,
  serialize,
  deserialize,
  HACK_LINES,
  COMMANDS,
  TEMPLATES,
  complete,
  ensureDir,
  writeFile,
  listFiles,
  walkFiles,
  projectStats,
  applyTemplate,
};
