// lib/music/youtube-player.js
// /music — the YouTube IFrame API, client side (Merlin, Dec 5 2026).
//
// The /music page renders YouTube tracks in a bare <iframe> — and a bare
// iframe tells the page NOTHING: no play/pause events, no position, no
// duration. The engine was forced to GUESS (an optimistic "playing"
// that its own 1-second timer contradicted a second later from the idle
// audio element), which is how the player showed stopped at 0:00 while
// the video played on at 0:20, and how the mini-player kept claiming
// "Playing in background" for a dead player.
//
// The IFrame API is the fix: it is a public script (no sign-in, no
// scope, no quota), and it turns the same iframe into a real player
// the engine can hear — play/pause/ended events plus getCurrentTime /
// getDuration. The page creates the player on its iframe and hands the
// controller to the engine; the engine polls it on its existing 1-second
// timer and uses it for pause / resume / seek. If the API script fails
// to load (offline, blocked), createYouTubePlayer returns null and the
// page falls back to the plain iframe — the engine still stops lying
// (it emits nothing for embeds it cannot hear), it just cannot report
// a live position for that track.
//
// Node-safe: every browser global is guarded; in Node both functions
// resolve null.

let apiPromise = null;

export function loadYouTubeIframeApi() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || typeof document === 'undefined') { resolve(null); return; }
      if (window.YT && window.YT.Player) { resolve(window.YT); return; }
      let settled = false;
      const done = (yt) => {
        if (settled) return;
        settled = true;
        resolve(yt || null);
      };
      const prevReady = typeof window.onYouTubeIframeAPIReady === 'function'
        ? window.onYouTubeIframeAPIReady
        : null;
      window.onYouTubeIframeAPIReady = () => {
        try { if (prevReady) prevReady(); } catch {}
        done(window.YT || null);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => done(null);
      document.head.appendChild(script);
      // The API normally calls back in under a second; a 12 s cap keeps
      // a blocked script from hanging the player forever.
      setTimeout(() => done(window.YT && window.YT.Player ? window.YT : null), 12000);
    } catch {
      resolve(null);
    }
  });
  return apiPromise;
}

// YT.PlayerState values (stable across API versions).
export const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };

function mapPlayerState(code) {
  if (code === YT_STATE.PLAYING) return 'playing';
  if (code === YT_STATE.PAUSED) return 'paused';
  if (code === YT_STATE.ENDED) return 'ended';
  if (code === YT_STATE.BUFFERING) return 'buffering';
  if (code === YT_STATE.CUED) return 'cued';
  return null;
}

// Attach to an EXISTING iframe element (it must carry enablejsapi=1 in
// its src — the page renders that). Returns a controller, or null when
// the API is unavailable. Never throws.
export async function createYouTubePlayer(iframeEl, videoId, callbacks = {}) {
  const YT = await loadYouTubeIframeApi();
  if (!YT || !YT.Player || !iframeEl || !videoId) return null;
  const { onStateChange = null, onReady = null, onError = null } = callbacks;
  let player = null;
  let ready = false;
  try {
    player = new YT.Player(iframeEl, {
      videoId,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: () => {
          ready = true;
          try { if (typeof onReady === 'function') onReady(); } catch {}
        },
        onStateChange: (event) => {
          try {
            const state = mapPlayerState(event && event.data);
            if (state && typeof onStateChange === 'function') onStateChange(state, controller);
          } catch {}
        },
        onError: (event) => {
          try { if (typeof onError === 'function') onError(event && event.data); } catch {}
        },
      },
    });
  } catch {
    return null;
  }

  const controller = {
    videoId,
    get isReady() { return ready; },
    play() {
      try { if (player && typeof player.playVideo === 'function') player.playVideo(); } catch {}
    },
    pause() {
      try { if (player && typeof player.pauseVideo === 'function') player.pauseVideo(); } catch {}
    },
    seekTo(seconds) {
      const t = Number(seconds);
      if (!Number.isFinite(t) || t < 0) return;
      try { if (player && typeof player.seekTo === 'function') player.seekTo(t, true); } catch {}
    },
    getCurrentTime() {
      try {
        if (!player || typeof player.getCurrentTime !== 'function') return 0;
        const t = Number(player.getCurrentTime());
        return Number.isFinite(t) ? t : 0;
      } catch { return 0; }
    },
    getDuration() {
      try {
        if (!player || typeof player.getDuration !== 'function') return 0;
        const d = Number(player.getDuration());
        return Number.isFinite(d) ? d : 0;
      } catch { return 0; }
    },
    getPlayerState() {
      try {
        if (!player || typeof player.getPlayerState !== 'function') return -1;
        return player.getPlayerState();
      } catch { return -1; }
    },
    isPlaying() {
      return this.getPlayerState() === YT_STATE.PLAYING;
    },
    destroy() {
      ready = false;
      try { if (player && typeof player.destroy === 'function') player.destroy(); } catch {}
      player = null;
    },
  };
  return controller;
}
