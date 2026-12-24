// Battleship — OASIS-linked host panel (adapter UI).
// Sits inside the native Lobby untouched: the existing "Host Multiplayer
// Game" button keeps its own code flow. This panel creates a LINKED lobby —
// the same 6-char code lives in olympus_battleship_rooms AND oasis_rooms —
// and shows the universal OASIS ShareRoomCode control so the host can copy
// or share a /battleship?code=XXXXXX deep link.
'use client';

import { useState } from 'react';
import { supabase } from '@/lib/battleship/supabase';
import { useGameStore } from '@/store/battleship/useGameStore';
import { createLinkedLobby } from '@/lib/battleship/oasis-adapter';
import ShareRoomCode from '@/components/oasis/ShareRoomCode';
import { getGame } from '@/lib/oasis/games';
import { BATTLESHIP_LOBBY_WRAPS as W, lobbyWrapBg, lobbyWrapText } from '@/lib/battleship/lobby-wraps';

const game = getGame('battleship');
const THEME = (game && game.theme) || {};

export default function OasisLinkedHost() {
  const setGameMode = useGameStore((state) => state.setGameMode);
  const setRoomId = useGameStore((state) => state.setRoomId);
  const [code, setCode] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleHost = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setErrorMsg('Sign in to host.');
        setLoading(false);
        return;
      }
      const { code: fresh } = await createLinkedLobby(supabase, { userId: user.id });
      setCode(fresh);
    } catch (e) {
      setErrorMsg((e && e.message) || 'Could not create a shareable battle.');
    }
    setLoading(false);
  };

  const enterBattle = () => {
    setGameMode('pvp');
    setRoomId(code, true);
  };

  if (!code) {
    return (
      <div className="flex flex-col w-full gap-2">
        <button
          onClick={handleHost}
          disabled={loading}
          className="w-full px-6 py-4 text-sm font-bold tracking-widest uppercase transition-all border border-cyan-200/60 rounded-lg shadow-[0_0_22px_rgba(34,211,238,0.25)] hover:brightness-125 hover:shadow-[0_0_28px_rgba(34,211,238,0.45)] active:scale-95 disabled:opacity-50"
          style={lobbyWrapBg(W.ocean, 'rgba(3,60,90,0.45), rgba(2,30,55,0.6)')}
        >
          <span style={lobbyWrapText(W.foam, 'rgba(236,254,255,0.62), rgba(207,250,254,0.62)')}>{loading ? 'OPENING ROOM…' : 'Host with Share Code'}</span>
        </button>
        {errorMsg && <p className="text-xs font-bold text-center animate-pulse" style={lobbyWrapText(W.spray, 'rgba(254,205,211,0.78), rgba(254,205,211,0.78)')}>{errorMsg}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-4">
      <ShareRoomCode
        gameSlug="battleship"
        code={code}
        codeLabel={(game && game.codeLabel) || 'FLEET CODE'}
        shareTitle={(game && game.shareTitle) || 'Battleship'}
        shareText={game && typeof game.shareText === 'function' ? game.shareText(code) : undefined}
        theme={THEME}
      />
      <button
        onClick={enterBattle}
        className="w-full px-6 py-4 text-sm font-black tracking-widest uppercase transition-all border border-cyan-200/70 rounded-lg shadow-[0_0_24px_rgba(34,211,238,0.35)] hover:brightness-125 hover:shadow-[0_0_30px_rgba(34,211,238,0.5)] active:scale-95"
        style={lobbyWrapBg(W.rogueWave, 'rgba(4,70,100,0.42), rgba(2,34,58,0.58)')}
      >
        <span style={lobbyWrapText(W.foam, 'rgba(236,254,255,0.66), rgba(207,250,254,0.66)')}>Enter Fleet Setup →</span>
      </button>
      <p className="text-[10px] font-bold tracking-widest uppercase text-center" style={lobbyWrapText(W.spray, 'rgba(207,250,254,0.6), rgba(207,250,254,0.6)')}>
        Share the code — your rival jumps straight into your battle from the link.
      </p>
    </div>
  );
}
