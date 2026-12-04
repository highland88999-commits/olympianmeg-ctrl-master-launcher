// components/radio/MyMusicPanel.jsx
// "My Music" source panel — the listener's own /music library, played
// through the same system as /music (Dec 4, 2026: the radio moved
// onto the /music system). This replaces the retired MySpotifyPanel:
// the user's Spotify content lives inside their unified library now
// (imports + previews + Premium SDK playback), so the radio's second
// source is the library itself — not a separate Spotify search UI.
//
// - Tap a song to play it (through the shared playback engine).
// - The list is the /music library in library order; the radio's
//   shuffle toggle shuffles it like any other queue.
// - Empty library: a plain-English note + a link to /music, never a
//   fake list.

'use client';

import { Music2, ExternalLink } from 'lucide-react';
import { useRadio } from './RadioProvider';

export default function MyMusicPanel() {
  const { library, libraryLoaded, libraryIndex, playLibraryAt } = useRadio();
  const tracks = Array.isArray(library) ? library : [];

  if (!libraryLoaded) {
    return (
      <p className="px-6 py-8 text-center text-sm leading-relaxed text-white/60">
        Loading your library…
      </p>
    );
  }

  if (!tracks.length) {
    return (
      <div className="px-6 py-8 text-center">
        <p className="text-sm leading-relaxed text-white/60">
          Your library is empty — add songs in Music and they will show
          up here, ready to play.
        </p>
        <a
          href="/music"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        >
          <ExternalLink size={15} aria-hidden="true" /> Open Music
        </a>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between px-3 pb-1">
        <span className="text-[11px] text-white/50">
          {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} in your library
        </span>
        <a
          href="/music"
          className="flex items-center gap-1 text-[11px] font-medium text-teal-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300"
        >
          <ExternalLink size={12} aria-hidden="true" /> Open in Music
        </a>
      </div>
      <div className="custom-scrollbar mt-1 min-h-0 flex-1 overflow-y-auto px-1.5" role="listbox" aria-label="Your music library — tap a song to play it">
        {tracks.map((track, i) => {
          const active = i === libraryIndex;
          return (
            <button
              key={track.id || i}
              type="button"
              onClick={() => playLibraryAt(i)}
              aria-label={`Play ${track.title} by ${track.artist}`}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left transition-colors motion-reduce:transition-none hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-300 ${active ? 'bg-white/10' : ''}`}
            >
              <Music2 size={14} className="shrink-0 text-teal-300" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-white">{track.title}</span>
                <span className="block truncate text-xs text-white/60">{track.artist}</span>
              </span>
              {active && (
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                  Now playing
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
