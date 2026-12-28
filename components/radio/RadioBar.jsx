// components/radio/RadioBar.jsx
// Nexus universe radio — persistent collapsible audio control for the launcher shell.
//
// Three states, one paradigm:
//   COLLAPSED           — slim bottom bar: current track + play/pause + next.
//                         One tap on the track expands the library.
//                         (Not the first-visit default any more: the bar
//                         overlapped page controls on 91 probed routes,
//                         so a first visit starts MINIMIZED and the
//                         Concourse Radio tile brings it out — a stored
//                         preference always wins. See RadioProvider.)
//   EXPANDED            — radio library opens UPWARD above the bar as a
//                         scrollable sheet (bottom-sheet behavior on mobile):
//                         tap any song to play it; full transport (previous,
//                         play/pause, next), shuffle toggle, the player box,
//                         and the deep link. Collapses back into the slim bar.
//   MINIMIZED           — interim dock chip (bottom-right). The radio registers
//                         itself in the shared window-dock registry
//                         (lib/window-dock/registry.js), so the future universal
//                         dock picks it up with the same behavior everywhere.
//
// Dec 4, 2026 — the radio plays through the /music system: the same
// library, the same source resolver (paid first, then free, no prompt),
// the same playback engine as /music. The player box shows whichever
// transport is playing — the Spotify Embed (anonymous previews, the
// last resort), a YouTube embed, or a SoundCloud embed. Full tracks
// play through Spotify Premium or Apple Music with no box at all.
// Playing state comes only from real playback events — never faked.
// Safari: the bar sits above the Safari chrome via env(safe-area-inset-bottom).
// Reduced motion: transitions collapse under prefers-reduced-motion.

'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Dices, ChevronDown,
  Minus, ExternalLink, Music2, ListMusic,
} from 'lucide-react';
import { useRadio } from './RadioProvider';
import SpotifyEmbed from './SpotifyEmbed';
import MyMusicPanel from './MyMusicPanel';
import CollabInviteCard from './CollabInviteCard';
import { queueTrackLabel, VAULT, vaultReady } from '@/lib/radio/station';
import { SOURCES, SOURCE_LABELS } from '@/lib/radio/spotify-auth';

const iconBtn =
  'rounded-full p-2 text-white/80 transition-colors motion-reduce:transition-none hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300';

function TrackRow({ track, index, active, onPlay }) {
  if (!track) return null;
  return (
    <button
      type="button"
      onClick={() => onPlay(index)}
      aria-label={`Play ${track.title} by ${track.artist}`}
      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left transition-colors motion-reduce:transition-none hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300 ${active ? 'bg-white/10' : ''}`}
    >
      <Music2 size={14} className="shrink-0 text-teal-300" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm text-white">
          {track.title}{track.explicit ? ' [E]' : ''}
        </span>
        <span className="block truncate text-xs text-white/60">
          {track.artist} · {queueTrackLabel(track)}
        </span>
      </span>
      {active && (
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
          Now playing
        </span>
      )}
    </button>
  );
}

function TransportRow({ big = false }) {
  const { playing, engineReady, shuffle, togglePlay, next, prev, toggleShuffle, reshuffle } = useRadio();
  const playSize = big ? 22 : 18;
  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2" role="group" aria-label="Playback controls">
      <button type="button" onClick={prev} aria-label="Previous track" title="Previous track" className={iconBtn}>
        <SkipBack size={big ? 20 : 18} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={togglePlay}
        disabled={!engineReady}
        aria-label={playing ? 'Pause' : engineReady ? 'Play' : 'Loading player'}
        title={playing ? 'Pause' : 'Play'}
        className={`${big ? 'p-3.5' : 'p-2.5'} rounded-full bg-teal-300 text-black transition-opacity motion-reduce:transition-none hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40`}
      >
        {playing
          ? <Pause size={playSize} aria-hidden="true" />
          : <Play size={playSize} aria-hidden="true" className="ml-0.5" />}
      </button>
      <button type="button" onClick={next} aria-label="Next track" title="Next track" className={iconBtn}>
        <SkipForward size={big ? 20 : 18} aria-hidden="true" />
      </button>
      <span className="mx-1 h-6 w-px bg-white/15" aria-hidden="true" />
      <button
        type="button"
        onClick={toggleShuffle}
        aria-pressed={shuffle}
        aria-label={shuffle ? 'Turn shuffle off' : 'Turn shuffle on'}
        title={shuffle ? 'Shuffle is on' : 'Shuffle is off'}
        className={`${iconBtn} ${shuffle ? '!text-teal-300' : '!text-white/45'}`}
      >
        <Shuffle size={17} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={reshuffle}
        aria-label="Shuffle the order again"
        title="Shuffle the order again"
        className={iconBtn}
      >
        <Dices size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

function SourceToggle() {
  const { source, setSource } = useRadio();
  const opt = (key) => (
    <button
      key={key}
      type="button"
      onClick={() => setSource(key)}
      aria-pressed={source === key}
      aria-label={`Switch radio source to ${SOURCE_LABELS[key]}`}
      className={`flex-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300 ${source === key ? 'bg-teal-300 text-black' : 'text-white/70 hover:text-white'}`}
    >
      {SOURCE_LABELS[key]}
    </button>
  );
  return (
    <div
      className="flex rounded-full border border-white/12 bg-white/5 p-1"
      role="group"
      aria-label="Radio source"
      title="Switch between the house station and your own music library"
    >
      {opt(SOURCES.NEXUS)}
      {opt(SOURCES.MY_MUSIC)}
    </div>
  );
}

// The player box: whichever transport is playing right now. The
// Spotify Embed host stays mounted inside its box (the engine uses its
// controller as the last-resort transport); when a YouTube or
// SoundCloud track is playing, the Spotify box hides (its embed is
// paused then, so hiding it throttles nothing) and the free embed
// shows instead. Full tracks (Premium / Apple Music / your own files)
// need no box at all.
function PlayerBox() {
  const { engineEmbed, engineNote, spotify, setExpanded } = useRadio();
  const freeEmbed = engineEmbed && (engineEmbed.kind === 'youtube' || engineEmbed.kind === 'soundcloud');
  // The Spotify preview card shows ONLY while the embed candidate is
  // the transport playing. It used to render unconditionally, so it
  // sat stuck over the My Music list showing a stale preview track
  // while something else (or nothing) played. The host stays mounted
  // in the hidden slot so the controller survives.
  const spotifyEmbedActive = Boolean(engineEmbed && engineEmbed.kind === 'spotify-embed');
  const note = engineNote
    || (spotify.premium
      ? 'Full tracks play through your Spotify Premium.'
      : 'Playing 30-second previews. For full tracks, open the album in the Spotify app — full playback needs Spotify Premium.');
  return (
    <div className="px-3 pt-2">
      <div className={spotifyEmbedActive ? 'overflow-hidden rounded-xl border border-white/10' : 'hidden'} aria-hidden={!spotifyEmbedActive}>
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Spotify preview</span>
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Hide Spotify preview card"
            title="Hide preview card"
            className={iconBtn}
          >
            ✕
          </button>
        </div>
        <SpotifyEmbed />
      </div>
      {freeEmbed && engineEmbed.kind === 'youtube' && (
        <div className="overflow-hidden rounded-xl border border-white/10">
          <iframe
            title="YouTube player"
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(engineEmbed.id)}?autoplay=1&rel=0`}
            width="100%"
            height="152"
            frameBorder="0"
            allow="autoplay; encrypted-media"
            allowFullScreen
          />
        </div>
      )}
      {freeEmbed && engineEmbed.kind === 'soundcloud' && (
        <div className="overflow-hidden rounded-xl border border-white/10">
          <iframe
            title="SoundCloud player"
            src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(engineEmbed.url)}&auto_play=true`}
            width="100%"
            height="152"
            frameBorder="0"
            allow="autoplay"
          />
        </div>
      )}
      <p className="mt-2 text-[11px] leading-snug text-white/60">{note}</p>
    </div>
  );
}

function LibrarySheet() {
  const { station, queue, index, playAt, contributions, setExpanded, setMinimized, source } = useRadio();
  // Library section: the radio library is two playlists — the station and the
  // Full Vault. 'everything' shows the playback queue in order; the other two
  // group by source, plain-English.
  const [section, setSection] = useState('everything');
  const stationCount = queue.filter((t) => t.source === 'station').length;
  const vaultCount = queue.filter((t) => t.source === 'vault').length;
  const visible = queue
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => section === 'everything' || t.source === section);

  const pill = (key, label) => (
    <button
      key={key}
      type="button"
      onClick={() => setSection(key)}
      aria-pressed={section === key}
      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300 ${section === key ? 'bg-teal-300 text-black' : 'bg-white/10 text-white/75 hover:bg-white/15 hover:text-white'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex min-h-0 flex-col">
      {/* Mobile bottom-sheet handle — tap to collapse */}
      <button
        type="button"
        onClick={() => setExpanded(false)}
        aria-label="Collapse radio panel"
        className="mx-auto flex w-16 items-center justify-center py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300"
      >
        <span className="h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />
      </button>

      <div className="flex items-center justify-between px-3 pb-1">
        <h2 className="min-w-0 flex-1 truncate text-xs font-semibold uppercase tracking-wider text-white/70">
          {source === SOURCES.MY_MUSIC ? SOURCE_LABELS[SOURCES.MY_MUSIC] : station.name}
        </h2>
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-label="Collapse back to the slim bar"
          title="Collapse"
          className={iconBtn}
        >
          <ChevronDown size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => { setExpanded(false); setMinimized(true); }}
          aria-label="Minimize radio to the dock"
          title="Minimize to dock"
          className={iconBtn}
        >
          <Minus size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="px-3 pb-1">
        <SourceToggle />
      </div>

      {source === SOURCES.MY_MUSIC ? (
        <>
          <div className="px-3">
            <TransportRow big />
          </div>
          <PlayerBox />
          <div className="mt-2 flex min-h-0 flex-1 flex-col px-1.5">
            <MyMusicPanel />
          </div>
        </>
      ) : (
      <>
      <div className="px-3">
        <TransportRow big />
      </div>

      <PlayerBox />

      {/* Collaborate invite (retired 2026-10-06 — the station is an album now,
          not a collaborative playlist; the card stays dormant). */}
      <CollabInviteCard />

      <div className="mt-2 flex items-center justify-between px-3">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/70">
          <ListMusic size={13} aria-hidden="true" /> Radio library
        </h3>
        {contributions.length > 0 && (
          <span className="text-[11px] text-white/50">
            +{contributions.reduce((n, c) => n + c.trackCount, 0)} from pocket universes
          </span>
        )}
      </div>

      <div className="flex gap-1.5 px-3 pt-2" role="group" aria-label="Choose library section">
        {pill('everything', 'Everything')}
        {pill('station', `Station (${stationCount})`)}
        {pill('vault', `Full Vault (${vaultCount})`)}
      </div>

      {section === 'vault' && vaultCount === 0 ? (
        <p className="px-6 py-8 text-center text-sm leading-relaxed text-white/60">
          The Full Vault is empty — no tracks in it yet.
        </p>
      ) : (
        <div className="custom-scrollbar mt-1 min-h-0 flex-1 overflow-y-auto px-1.5" role="listbox" aria-label="Radio library — tap a song to play it">
          {visible.map(({ t, i }) => (
            <TrackRow key={`${t.id || t.spotifyUri || t.uri}-${i}`} track={t} index={i} active={i === index} onPlay={playAt} />
          ))}
        </div>
      )}

      <div className="px-3 pb-1 pt-2">
        <a
          href={station.openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1DB954] px-4 py-2.5 text-sm font-semibold text-black transition-opacity motion-reduce:transition-none hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <ExternalLink size={15} aria-hidden="true" /> Open “{station.name}” in Spotify
        </a>
        {vaultReady() && VAULT.openUrl && (
          <a
            href={VAULT.openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors motion-reduce:transition-none hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <ExternalLink size={15} aria-hidden="true" /> Open “{VAULT.name}” in Spotify
          </a>
        )}
        <p className="mt-1.5 text-center text-[11px] text-white/45">
          Pocket universes can still contribute tracks — they play as an encore after the album.
        </p>
      </div>
      </>
      )}
    </div>
  );
}

export default function RadioBar() {
  const {
    station, current, playing, engineReady, shuffle,
    minimized, expanded, togglePlay, next, prev, toggleShuffle,
    setMinimized, setExpanded, source, sourceLabel, isPreview, library,
  } = useRadio();
  const isMyMusic = source === SOURCES.MY_MUSIC;

  // Overlap bundle (Dec 15, 2026): park the dock while a game
  // action cluster owns the bottom of the screen (olympus:game-orbs
  // — Perfect Storm throttle orbs, Alien/Predator grids, ControlsCore
  // right columns) or the Christmas greeting owns the screen
  // (olympus:seasonal-overlay, Skip button bottom-right). Parking
  // is visual only: the stored minimized preference is untouched,
  // the embed host stays mounted in the 1px slot (audio keeps
  // playing), and opening the library from the Concourse Radio
  // tile (expanded) always wins over parking.
  const [gameSources, setGameSources] = useState(() => new Set());
  const [overlayUp, setOverlayUp] = useState(false);
  useEffect(() => {
    const onGameOrbs = (e) => {
      const source = e?.detail?.source || 'game';
      setGameSources((prev) => {
        const next = new Set(prev);
        if (e?.detail?.visible) next.add(source); else next.delete(source);
        return next;
      });
    };
    const onOverlay = (e) => setOverlayUp(!!e?.detail?.visible);
    window.addEventListener('olympus:game-orbs', onGameOrbs);
    window.addEventListener('olympus:seasonal-overlay', onOverlay);
    return () => {
      window.removeEventListener('olympus:game-orbs', onGameOrbs);
      window.removeEventListener('olympus:seasonal-overlay', onOverlay);
    };
  }, []);
  const pathname = usePathname();
  // /music has its own player (row + bottom bar + icon from one
  // engine state): the radio bar parks there — invisible, embed host
  // kept alive in the 1px slot — instead of presenting a second,
  // disagreeing bottom bar and preview card over the library.
  const onMusicPage = pathname === '/music';
  const parked = onMusicPage || minimized || ((gameSources.size > 0 || overlayUp) && !expanded);

  // The Concourse rehoused the radio's hub presence: its Radio tile
  // fires `olympus:concourse-open` — un-minimize and open the library.
  useEffect(() => {
    const handler = (e) => {
      if (e?.detail?.tile !== 'radio') return;
      setMinimized(false);
      setExpanded(true);
    };
    window.addEventListener('olympus:concourse-open', handler);
    return () => window.removeEventListener('olympus:concourse-open', handler);
  }, [setMinimized, setExpanded]);

  // MINIMIZED — the dock chip retired 2026-10-20 (Merlin): the radio
  // lives in the Concourse now; its Radio tile (and the Concourse
  // mini-player) un-minimize and open the library. The bar renders
  // nothing VISIBLE — but the library sheet stays mounted in its
  // parked 1px slot, because the sheet holds the SpotifyEmbed host,
  // one of the engine's transports: unmounting it would stop embed
  // playback (Merlin's round-3 report; fixed 2026-10-23). The slot
  // is visibility:hidden, never display:none — the same rule as the
  // closed sheet below: display:none can throttle the embed's audio.
  if (parked) {
    return (
      <div
        className="fixed inset-x-0 bottom-0 z-[70]"
        role="region"
        aria-label={`Nexus radio — ${station.shortName}`}
      >
        <div
          aria-hidden="true"
          className="invisible pointer-events-none fixed bottom-0 left-0 h-px w-px overflow-hidden opacity-0"
        >
          <LibrarySheet />
        </div>
      </div>
    );
  }

  const sheetOpen = expanded;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[70]"
      role="region"
      aria-label={`Nexus radio — ${station.shortName}`}
    >
      {/*
        Library sheet. Always mounted so the Spotify embed host (one of
        the engine's transports) is never unmounted: when closed it
        parks in a 1px visibility:hidden slot — audio keeps playing,
        controls unfocusable. (display:none would risk throttling the
        embed's audio.)
      */}
      <div
        aria-hidden={!sheetOpen}
        className={
          sheetOpen
            ? 'relative mx-2 mb-2 max-h-[72dvh] overflow-y-auto rounded-2xl border border-white/15 bg-black/92 shadow-2xl backdrop-blur-xl sm:mx-auto sm:max-w-xl'
            : 'invisible pointer-events-none fixed bottom-0 left-0 h-px w-px overflow-hidden opacity-0'
        }
      >
        <LibrarySheet />
      </div>

      {/* Slim transport strip directly ABOVE the collapsed bar: previous /
          next track. Only in the collapsed state — when the library sheet is
          open, the full TransportRow already lives inside it. The bar below
          carries the safe-area padding, so this strip always clears the
          Safari chrome. */}
      {!sheetOpen && (
        <div className="pointer-events-none flex justify-center pb-1.5" role="group" aria-label="Track transport">
          <div className="pointer-events-auto flex items-center gap-6 rounded-full border border-white/10 bg-black/70 px-5 py-1 shadow-lg backdrop-blur-md">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous track"
              title="Previous track"
              className={iconBtn}
            >
              <SkipBack size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next track"
              title="Next track"
              className={iconBtn}
            >
              <SkipForward size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* COLLAPSED — slim bar: track + play/pause + next. Tap the track to expand. */}
      <div
        className="border-t border-white/10 bg-black/85 backdrop-blur-md"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex h-14 items-center gap-1.5 px-2 sm:gap-2 sm:px-3">
          <button
            type="button"
            onClick={togglePlay}
            disabled={!engineReady}
            aria-label={playing ? 'Pause' : engineReady ? 'Play' : 'Loading player'}
            title={playing ? 'Pause' : 'Play'}
            className="rounded-full bg-teal-300 p-2.5 text-black transition-opacity motion-reduce:transition-none hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40"
          >
            {playing
              ? <Pause size={18} aria-hidden="true" />
              : <Play size={18} aria-hidden="true" className="ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={next}
            aria-label="Next track"
            title="Next track"
            className={iconBtn}
          >
            <SkipForward size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-expanded={false}
            aria-label={isMyMusic
              ? `Expand My Music — ${current ? `now showing ${current.title} by ${current.artist}` : 'your library is empty'}`
              : `Expand radio library — now showing ${current ? `${current.title} by ${current.artist}` : station.shortName}`}
            title="Expand"
            className="min-w-0 flex-1 rounded-lg px-2 py-1 text-left transition-colors motion-reduce:transition-none hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300"
          >
            <span className="block truncate text-sm font-medium text-white">
              {current ? `${current.title}${current.explicit ? ' [E]' : ''}` : (isMyMusic ? 'My Music' : station.shortName)}
            </span>
            <span className="block truncate text-[11px] text-white/55">
              {current ? `${current.artist} · ` : ''}{isMyMusic ? 'My Music' : station.shortName}
              {isMyMusic && !current && library.length === 0 ? ' — empty, add songs in Music' : ''}
              {isPreview && (
                <span
                  className="ml-1 rounded bg-white/10 px-1 py-px text-[10px] uppercase tracking-wide text-white/60"
                  title="30-second preview — full tracks need Spotify Premium or Apple Music"
                >
                  Preview
                </span>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleShuffle}
            aria-pressed={shuffle}
            aria-label={shuffle ? 'Turn shuffle off' : 'Turn shuffle on'}
            title={shuffle ? 'Shuffle is on' : 'Shuffle is off'}
            className={`${iconBtn} ${shuffle ? '!text-teal-300' : '!text-white/45'}`}
          >
            <Shuffle size={17} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize radio to the dock"
            title="Minimize to dock"
            className={iconBtn}
          >
            <Minus size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
