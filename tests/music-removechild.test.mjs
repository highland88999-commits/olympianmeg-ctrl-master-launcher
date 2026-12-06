// tests/music-removechild.test.mjs — the /music removeChild crash + the
// parallelRoutes crash that followed it (node, no browser).
// Run: node --test tests/music-removechild.test.mjs (from the repo root).
//
// Pins the Dec 5 ~20:02 iPhone crash (Safari iOS 18.7, installed
// standalone /music, same session as the Google sign-in attempts):
//
//   1. removeChild — "The object can not be found here", React commit
//      phase. Cause, verified in code + the vendors' own docs: the
//      YouTube IFrame API REPLACES the element it is given with its own
//      iframe ("The IFrame API will replace the specified element with
//      the <iframe> element containing the player"), and Spotify's
//      createController likewise replaces its element ("DOM element
//      that you'd like replaced by the Embed"). /music handed both APIs
//      a React-rendered node (the YouTube <iframe>, the Spotify <div>),
//      so the API swapped that node out from under React — and when the
//      box closed (ytEmbedId cleared: track end, error, source switch,
//      or the auth-state re-render after the Google return) React's
//      commit called removeChild on a node that was already gone.
//      Fix: the APIs mount on a host div created imperatively inside a
//      React-owned box (mountYouTubePlayer / mountSpotifyEmbed). React
//      owns the box and never sees the host; the API owns the host and
//      the iframe it becomes. One owner per node, no double removal —
//      no try/catch band-aid anywhere.
//   2. parallelRoutes — "null is not an object (evaluating
//      't.parallelRoutes.get')", one minute later. Cause: Merlin tapped
//      "Reload the hub" on the global-error screen, and Next 14.2.35's
//      global-error reset() is broken — it rebuilds the router state
//      via fillLazyItemsTillLeafWithHead on a null tree (Next.js issue
//      #55462). Fix: the button does a full window.location.reload(),
//      which rebuilds the router state from the server. The words are
//      route-aware too (lib/global-error-copy.js): on /music it talks
//      about Music, because the standalone Music app has no hub in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// --- Minimal fake DOM -------------------------------------------------------
// Enough of the DOM for the ownership rule: appendChild / removeChild /
// replaceChild with the real NotFoundError behaviour (removeChild of a
// node that is not a child throws).
class FakeNode {
  constructor(tag) {
    this.tagName = String(tag || 'DIV').toUpperCase();
    this.children = [];
    this.parentNode = null;
  }

  appendChild(child) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const i = this.children.indexOf(child);
    if (i === -1) {
      const err = new Error('NotFoundError: The object can not be found here.');
      err.name = 'NotFoundError';
      throw err;
    }
    this.children.splice(i, 1);
    child.parentNode = null;
    return child;
  }

  replaceChild(next, prev) {
    const i = this.children.indexOf(prev);
    if (i === -1) throw new Error('NotFoundError: The object can not be found here.');
    if (next.parentNode) next.parentNode.removeChild(next);
    this.children[i] = next;
    next.parentNode = this;
    prev.parentNode = null;
    return prev;
  }
}

function makeFakeDocument() {
  const head = new FakeNode('HEAD');
  return {
    head,
    createElement: (tag) => new FakeNode(tag),
  };
}

// Mimics the real YouTube IFrame API's documented behaviour: the player
// REPLACES the element it is given with its own iframe.
function makeFakeYT() {
  return {
    Player: class FakeYTPlayer {
      constructor(el, opts) {
        this._iframe = new FakeNode('IFRAME');
        this.videoId = opts && opts.videoId;
        if (el.parentNode) el.parentNode.replaceChild(this._iframe, el);
        if (opts && opts.events && typeof opts.events.onReady === 'function') {
          queueMicrotask(() => opts.events.onReady());
        }
      }

      getIframe() { return this._iframe; }

      playVideo() {}

      pauseVideo() {}

      seekTo() {}

      getCurrentTime() { return 0; }

      getDuration() { return 0; }

      getPlayerState() { return 1; }

      destroy() {
        if (this._iframe.parentNode) this._iframe.parentNode.removeChild(this._iframe);
      }
    },
  };
}

// Mimics the real Spotify IFrame API: createController REPLACES the
// element it is given with the Embed iframe.
function makeFakeSpotifyApi() {
  return {
    createController(el, _options, callback) {
      const iframe = new FakeNode('IFRAME');
      if (el.parentNode) el.parentNode.replaceChild(iframe, el);
      const controller = {
        destroy() {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        },
      };
      if (typeof callback === 'function') callback(controller);
      return controller;
    },
  };
}

// Fresh module instance per scenario (the loader caches its promise
// per module, so a query string gives each scenario its own cache).
async function loadYoutubePlayer(tag) {
  return import(`../lib/music/youtube-player.js?scenario=${tag}`);
}

function installGlobals({ yt = null } = {}) {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  globalThis.window = yt ? { YT: yt } : {};
  globalThis.document = makeFakeDocument();
  return () => {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevDocument === undefined) delete globalThis.document;
    else globalThis.document = prevDocument;
  };
}

// --- 1. The crash mechanism, reproduced with the OLD pattern ----------------
test('the old pattern reproduces the crash: handing React’s iframe to YT.Player leaves React removing a node that is already gone', async () => {
  const restore = installGlobals({ yt: makeFakeYT() });
  try {
    const { createYouTubePlayer } = await loadYoutubePlayer('old-pattern');
    // React’s tree: page > box > iframe (the iframe is React-rendered).
    const page = new FakeNode('DIV');
    const box = new FakeNode('DIV');
    const iframe = new FakeNode('IFRAME');
    page.appendChild(box);
    box.appendChild(iframe);
    const controller = await createYouTubePlayer(iframe, 'dQw4w9WgXcQ', {});
    assert.ok(controller, 'player is created');
    // The API replaced React’s iframe with its own — React still
    // believes its iframe is the box’s child.
    assert.equal(box.children.length, 1);
    assert.notEqual(box.children[0], iframe);
    assert.equal(box.children[0].tagName, 'IFRAME');
    // The box closes (ytEmbedId clears): React’s commit removes what
    // it believes is its child — the node the API already swapped out.
    assert.throws(() => box.removeChild(iframe), /can not be found here/);
  } finally {
    restore();
  }
});

// --- 2. The fix: single ownership for the YouTube player --------------------
test('mountYouTubePlayer keeps one owner per node: React’s unmount of the box succeeds and takes the API iframe with it', async () => {
  const restore = installGlobals({ yt: makeFakeYT() });
  try {
    const { mountYouTubePlayer } = await loadYoutubePlayer('new-pattern');
    const page = new FakeNode('DIV');
    const box = new FakeNode('DIV');
    page.appendChild(box);
    const mounted = await mountYouTubePlayer(box, 'dQw4w9WgXcQ', {});
    assert.ok(mounted, 'player mounts');
    assert.ok(mounted.controller, 'controller is handed back');
    // The box — the only node React tracks — still holds exactly one
    // child, and it is the API’s iframe, not the host React never saw.
    assert.equal(box.children.length, 1);
    assert.equal(box.children[0].tagName, 'IFRAME');
    assert.notEqual(box.children[0], mounted.host);
    // React unmounts the box: the remove succeeds — the box was never
    // replaced — and the API iframe leaves with it.
    page.removeChild(box);
    assert.equal(page.children.length, 0);
  } finally {
    restore();
  }
});

test('mountYouTubePlayer dispose() takes the player down and leaves the box empty for React', async () => {
  const restore = installGlobals({ yt: makeFakeYT() });
  try {
    const { mountYouTubePlayer } = await loadYoutubePlayer('dispose');
    const page = new FakeNode('DIV');
    const box = new FakeNode('DIV');
    page.appendChild(box);
    const mounted = await mountYouTubePlayer(box, 'dQw4w9WgXcQ', {});
    assert.ok(mounted);
    mounted.dispose();
    assert.equal(box.children.length, 0, 'the API iframe is gone');
    // React can still remove the box it owns — exactly once.
    page.removeChild(box);
    assert.equal(page.children.length, 0);
  } finally {
    restore();
  }
});

test('mountYouTubePlayer removes its host when the API is unavailable, so a retry starts clean', async () => {
  // No YT on the window: the loader falls through to the script + the
  // 12 s cap. Fast-forward that cap so the test does not wait it out.
  const realSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...args) => (
    ms >= 12000 ? realSetTimeout(fn, 0, ...args) : realSetTimeout(fn, ms, ...args)
  );
  const restore = installGlobals({ yt: null });
  try {
    const { mountYouTubePlayer } = await loadYoutubePlayer('api-missing');
    const box = new FakeNode('DIV');
    const mounted = await mountYouTubePlayer(box, 'dQw4w9WgXcQ', {});
    assert.equal(mounted, null, 'no player without the API');
    assert.equal(box.children.length, 0, 'no leaked host div left in the box');
  } finally {
    restore();
    globalThis.setTimeout = realSetTimeout;
  }
});

// --- 3. The same rule for the Spotify embed ---------------------------------
test('mountSpotifyEmbed keeps one owner per node; handing React’s div straight to createController reproduces the crash', async () => {
  const restore = installGlobals();
  try {
  const { mountSpotifyEmbed } = await import('../lib/music/spotify-embed-api.js');
  const api = makeFakeSpotifyApi();
  // OLD pattern: React’s div goes straight to the API.
  const oldPage = new FakeNode('DIV');
  const oldBox = new FakeNode('DIV');
  const reactDiv = new FakeNode('DIV');
  oldPage.appendChild(oldBox);
  oldBox.appendChild(reactDiv);
  api.createController(reactDiv, { uri: 'spotify:track:x' }, () => {});
  assert.throws(() => oldBox.removeChild(reactDiv), /can not be found here/);
  // NEW pattern: the API mounts on an imperative host inside the box.
  const page = new FakeNode('DIV');
  const box = new FakeNode('DIV');
  page.appendChild(box);
  const host = mountSpotifyEmbed(box, api, { uri: 'spotify:track:x' }, () => {});
  assert.ok(host, 'host is returned');
  assert.equal(box.children.length, 1);
  assert.equal(box.children[0].tagName, 'IFRAME');
  assert.notEqual(box.children[0], host);
  page.removeChild(box);
  assert.equal(page.children.length, 0);
  } finally {
    restore();
  }
});

// --- 4. The global-error fallback: reload, and Music words on /music --------
test('the global-error fallback reloads the page and never calls the broken reset', () => {
  const src = fs.readFileSync(new URL('../app/global-error.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('window.location.reload()'), 'full reload, not reset');
  assert.ok(!/\breset\(\)/.test(src), 'no reset() call anywhere in the file');
  assert.ok(src.includes('getGlobalErrorCopy'), 'words come from the route-aware copy');
});

test('the global-error copy names Music on /music and keeps the hub wording elsewhere', async () => {
  const { getGlobalErrorCopy } = await import('../lib/global-error-copy.js');
  const music = getGlobalErrorCopy('/music');
  assert.equal(music.title, 'Something glitched in Music');
  assert.equal(music.button, 'Reload Music');
  assert.ok(!/hub/i.test(`${music.title} ${music.body} ${music.button}`), 'no hub anywhere in the Music copy');
  assert.equal(getGlobalErrorCopy('/music/favorites').button, 'Reload Music');
  const hub = getGlobalErrorCopy('/');
  assert.equal(hub.title, 'Something glitched in the hub');
  assert.equal(hub.button, 'Reload the hub');
  assert.equal(getGlobalErrorCopy('/earth-2').button, 'Reload the hub');
  assert.equal(getGlobalErrorCopy('/musical').button, 'Reload the hub');
});

// --- 5. Source pins: the page no longer hands React nodes to the APIs -------
test('the /music page mounts both embed players through the single-owner helpers, never directly on a React node', () => {
  const src = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('mountYouTubePlayer('), 'YouTube mounts through the helper');
  assert.ok(src.includes('mountSpotifyEmbed('), 'Spotify mounts through the helper');
  assert.ok(src.includes('ytBoxRef'), 'the YouTube box is the React-owned container');
  assert.ok(src.includes('spotifyEmbedBoxRef'), 'the Spotify box is the React-owned container');
  assert.ok(!src.includes('ytIframeRef'), 'no React iframe ref is handed to the API any more');
  assert.ok(!src.includes('spotifyEmbedElRef'), 'no React div ref is handed to the API any more');
  assert.ok(!src.includes('createYouTubePlayer('), 'the page never calls the raw constructor helper');
  assert.ok(!src.includes('api.createController('), 'the page never calls createController directly');
});
