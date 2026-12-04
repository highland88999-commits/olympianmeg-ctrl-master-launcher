// components/radio/SpotifyEmbed.jsx
// Official Spotify Embed IFrame API host.
// https://developer.spotify.com/documentation/embeds
//
// This is the real playback engine for the station. Without the listener's
// Spotify Premium (logged in inside the embed), Spotify itself limits
// playback to 30-second previews — the UI must say so and must never claim
// otherwise. Playing state always comes from Spotify's own `playback_update`
// events; this component never invents it.
//
// Render contract: this component renders ONLY the bare host div. The parent
// (RadioBar) owns the wrapper and moves it between the visible panel slot and
// a 1px keep-alive slot — the host is never unmounted, so playback survives
// collapsing the panel.

'use client';

import { useEffect, useRef } from 'react';
import { useRadio } from './RadioProvider';
import { STATION } from '@/lib/radio/station';
import { loadSpotifyIframeApi } from '@/lib/music/spotify-embed-api';

export default function SpotifyEmbed() {
  const { current, registerController, handlePlaybackUpdate } = useRadio();
  const hostRef = useRef(null);
  const createdRef = useRef(false);
  const handlerRef = useRef(handlePlaybackUpdate);
  handlerRef.current = handlePlaybackUpdate;

  useEffect(() => {
    if (createdRef.current) return;
    createdRef.current = true;
    let cancelled = false;
    let controller = null;

    loadSpotifyIframeApi()
      .then((api) => {
        if (cancelled || !hostRef.current) return;
        const initialUri = current?.spotifyUri || current?.uri || STATION.albumUri;
        api.createController(
          hostRef.current,
          { width: '100%', height: '152', uri: initialUri },
          (ctl) => {
            if (cancelled) return;
            controller = ctl;
            try {
              ctl.addListener('playback_update', (e) => handlerRef.current(e));
            } catch {}
            registerController(ctl);
          }
        );
      })
      .catch(() => {
        if (!cancelled) registerController(null);
      });

    return () => {
      cancelled = true;
      // The provider owns the controller for the app session.
      if (controller) {
        try { controller.removeListener('playback_update'); } catch {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={hostRef} style={{ width: '100%' }} />;
}
