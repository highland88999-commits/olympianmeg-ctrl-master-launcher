// lib/music/soundcloud-player.js
// /music — the SoundCloud Widget API, client side (Merlin, Dec 6 2026).
//
// The /music page renders SoundCloud tracks in a bare <iframe> — and a
// bare iframe tells the page NOTHING: no play/pause events, no
// position, no duration. The engine was forced to GUESS (an optimistic
// "playing" set once at tryCandidate and never updated), which is how
// the page kept claiming "playing" for a dead iframe after iOS
// suspended it on lock.
//
// The Widget API is the fix: it is a public script (no sign-in, no
// scope, no quota), and it turns the same iframe into a real player
// the engine can hear — PLAY / PAUSE / FINISH events plus a
// PLAY_PROGRESS position feed. The page creates the widget on its
// iframe and hands the controller to the engine (the engine's single
// embedPlayer slot — the same one YouTube uses); the engine polls it
// on its existing 1-second timer and uses it for pause / resume /
// seek. If the API script fails to load (offline, blocked),
// createSoundCloudWidget returns null and the page falls back to the
// plain iframe — the engine still stops lying (it emits nothing for
// embeds it cannot hear), it just cannot report a live position for
// that track.
//
// Unlike the YouTube IFrame API, SC.Widget does NOT replace the
// iframe element — it wraps it. The React-rendered iframe stays
// React-owned, so there is no single-owner hazard here (no
// removeChild crash class); the widget only ever reads the element.
//
// Node-safe: every browser global is guarded; in Node both functions
// resolve null.
//
// Honest caveat (Dec 6 2026): whether the widget fires PAUSE when iOS
// suspends the iframe on lock is UNVERIFIED — lock-screen
// pause-on-suspend for SoundCloud may remain imperfect; his phone
// will tell.

let apiPromise = null;

export function loadSoundCloudWidgetApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || typeof document === 'undefined') { resolve(null); return; }
      if (window.SC && window.SC.Widget) { resolve(window.SC); return; }
      let settled = false;
      const done = (sc) => {
        if (settled) return;
        settled = true;
        resolve(sc && sc.Widget ? sc : null);
      };
      const script = document.createElement('script');
      script.src = 'https://w.soundcloud.com/player/api.js';
      script.async = true;
      script.onload = () => done(window.SC || null);
      script.onerror = () => done(null);
      document.head.appendChild(script);
      // The API normally loads in under a second; a 12 s cap keeps a
      // blocked script from hanging the player forever.
      setTimeout(() => done(window.SC && window.SC.Widget ? window.SC : null), 12000);
    } catch {
      resolve(null);
    }
  });
  return apiPromise;
}

// Widget event names. The real API exposes them as
// SC.Widget.Events.{PLAY,PAUSE,FINISH,PLAY_PROGRESS,READY}; the
// literals are the fallback when the constants are absent.
function scEvents(SC) {
  const fallback = { PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', PLAY_PROGRESS: 'playProgress', READY: 'ready' };
  try {
    const ev = SC && SC.Widget && SC.Widget.Events;
    if (!ev) return fallback;
    const out = {};
    for (const key of Object.keys(fallback)) {
      out[key] = typeof ev[key] === 'string' ? ev[key] : fallback[key];
    }
    return out;
  } catch {
    return fallback;
  }
}

// Wrap an EXISTING iframe element (it must already carry the
// SoundCloud player src — the page renders that). Returns a
// controller with the YouTube controller's interface — play / pause /
// seekTo / getCurrentTime / getDuration / isPlaying / destroy — or
// null when the API is unavailable. Never throws.
//
// The Widget API is callback-based (getPosition / getDuration take
// callbacks; seekTo takes milliseconds), so the controller caches
// position/duration from PLAY_PROGRESS events and playing state from
// PLAY / PAUSE / FINISH — the engine's 1-second poll then reads the
// cache synchronously, exactly as it reads the YouTube player.
export async function createSoundCloudWidget(iframeEl, callbacks = {}) {
  const SC = await loadSoundCloudWidgetApi();
  if (!SC || !SC.Widget || !iframeEl) return null;
  const { onStateChange = null, onReady = null, onError = null } = callbacks;
  let widget = null;
  let ready = false;
  let playing = false;
  let positionSec = 0;
  let durationSec = 0;
  try {
    widget = SC.Widget(iframeEl);
  } catch {
    return null;
  }
  if (!widget || typeof widget.bind !== 'function') return null;
  const events = scEvents(SC);
  const bound = [];
  const bind = (name, fn) => {
    try {
      if (widget && typeof widget.bind === 'function') {
        widget.bind(name, fn);
        bound.push(name);
      }
    } catch {}
  };
  const report = (state) => {
    try { if (typeof onStateChange === 'function') onStateChange(state, controller); } catch {}
  };
  const refreshDuration = () => {
    try {
      if (widget && typeof widget.getDuration === 'function') {
        widget.getDuration((ms) => {
          const d = Number(ms) / 1000;
          if (Number.isFinite(d) && d > 0) durationSec = d;
        });
      }
    } catch {}
  };
  bind(events.READY, () => {
    ready = true;
    refreshDuration();
    try { if (typeof onReady === 'function') onReady(); } catch {}
  });
  bind(events.PLAY, () => {
    playing = true;
    refreshDuration();
    report('playing');
  });
  bind(events.PAUSE, () => {
    playing = false;
    report('paused');
  });
  bind(events.FINISH, () => {
    playing = false;
    report('ended');
  });
  bind(events.PLAY_PROGRESS, (data) => {
    try {
      const ms = data && Number(data.currentPosition);
      if (Number.isFinite(ms) && ms >= 0) positionSec = ms / 1000;
      const rel = data && Number(data.relativePosition);
      if (Number.isFinite(rel) && rel > 0 && positionSec > 0) durationSec = positionSec / rel;
    } catch {}
  });
  // Seed the duration straight away for tracks that report it early.
  refreshDuration();

  const controller = {
    get isReady() { return ready; },
    play() {
      try { if (widget && typeof widget.play === 'function') widget.play(); } catch {}
    },
    pause() {
      try { if (widget && typeof widget.pause === 'function') widget.pause(); } catch {}
    },
    seekTo(seconds) {
      const t = Number(seconds);
      if (!Number.isFinite(t) || t < 0) return;
      try { if (widget && typeof widget.seekTo === 'function') widget.seekTo(Math.round(t * 1000)); } catch {}
    },
    getCurrentTime() {
      return positionSec;
    },
    getDuration() {
      return durationSec;
    },
    isPlaying() {
      return playing;
    },
    destroy() {
      ready = false;
      playing = false;
      try {
        if (widget && typeof widget.unbind === 'function') {
          for (const name of bound) {
            try { widget.unbind(name); } catch {}
          }
        }
      } catch {}
      widget = null;
    },
  };
  return controller;
}
