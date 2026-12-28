'use client';
import { useState, useEffect, useRef } from 'react';
import { BackButton } from '@/components/ui';
import { Pit } from '@/components/colosseum/Pit';
import { ColosseumGame, ROUND_SECONDS, INJECTOR_MAX } from '@/lib/colosseum/game';
import { SoundFX } from '@/lib/colosseum/audio';
import { fetchTopScores, fetchRoomScores, submitScore, sanitizeName } from '@/lib/colosseum/storage';
import { fx, unlockFx } from '@/lib/fx';
import { grantAchievement } from '@/lib/achievements/award';
import AchievementBanner from '@/components/achievements/AchievementBanner';
import OasisLobby from '@/components/oasis/Lobby';
import { supabase } from '@/lib/supabase';
import { AresBackdrop, AresButton, AresIcon, AresHeader, AresLoader, AresEmpty, AresPanel, ARES } from '@/components/ares/ares-chrome';
// WAVE 3 — the champion is a selectable roster rival (decision
// D5): pick chain in lib/colosseum/champion.js, Hulk by default.
import CharacterToken from '@/components/characters/CharacterToken';
import ControlsCore from '@/components/world/ControlsCore';
import { getEmbodiment, listEmbodiments, resolveSurfaceCharacterId } from '@/lib/characters/embodiment';
import {
  DEFAULT_CHAMPION_ID, chooseChampionCharacterId, resolveChampionCharacterId,
} from '@/lib/colosseum/champion';

// Merlin, Dec 28 2026: inside the Colosseum's timed bout the
// seated players battle each other plus the AI. AI seats fight
// in the pit and earn their glory there (no simulated numbers);
// human seats are live-linked over Supabase Realtime broadcast
// on colosseum-battle:<room code> — state ~5 Hz, hits travel to
// the owner's client. No room (NPC quick match) = AI only.
const fmtTime = (s) => `${Math.ceil(s)}s`;

export default function ColosseumPage() {
  const [screen, setScreen] = useState('menu'); // menu | game
  const [mode, setMode] = useState('arena'); // arena | boss
  const [match, setMatch] = useState(null); // OASIS launch payload
  const [snap, setSnap] = useState(null);
  const [result, setResult] = useState(null);
  const [popups, setPopups] = useState([]);
  const [hall, setHall] = useState([]);
  const [hallLoading, setHallLoading] = useState(true);
  const [roomBoard, setRoomBoard] = useState([]);
  const [playerName, setPlayerName] = useState('GLADIATOR');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  const [muted, setMuted] = useState(false);
  const [showHow, setShowHow] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);

  const [celebrateKey, setCelebrateKey] = useState(null); // achievement celebration
  const arenaChampionAwardedRef = useRef(false);

  // Fire-and-forget achievement grant. Signed-in users only (guests earn
  // nothing server-side); the banner shows only when the server confirms
  // a fresh award (awarded=false means already held — no repeat celebration).
  const getToken = async () => {
    try {
      const { data } = await supabase.auth.getSession();
      return data?.session?.access_token || null;
    } catch { return null; }
  };
  const award = (key) => {
    grantAchievement(key, getToken).then((r) => {
      if (r && r.awarded) setCelebrateKey((cur) => cur ?? key);
    }).catch(() => {});
  };

  // Arena Champion (PvP): rank 1 in a party room with at least 4 human
  // players. The room board holds human-submitted scores only (NPC glory
  // is a local simulated comparison, never posted). Evaluated once the
  // board refreshes after the player saves. NOTE: the grant route verifies
  // PvP wins via pvp_matches — no match records are written anywhere yet,
  // so this 403s until that path exists.
  useEffect(() => {
    if (!result?.room || arenaChampionAwardedRef.current || roomBoard.length < 4) return;
    const mine = roomBoard.find((s) => s.player_name === sanitizeName(playerName) && s.score === result.score);
    if (!mine) return;
    const rank = 1 + roomBoard.filter((s) => s.score > mine.score).length;
    if (rank === 1) {
      arenaChampionAwardedRef.current = true;
      award('colosseum-arena-champion');
    }
  }, [roomBoard, result, playerName]);
  // WAVE 3: the reigning champion rival (D5 — Hulk until chosen).
  const [championId, setChampionId] = useState(DEFAULT_CHAMPION_ID);
  const [playerCharId, setPlayerCharId] = useState(null);
  const [championOpen, setChampionOpen] = useState(false);

  useEffect(() => {
    // Picks live in localStorage — resolve after mount so the
    // first paint and the server markup agree.
    setChampionId(resolveChampionCharacterId());
  }, []);

  function chooseChampion(id) {
    if (chooseChampionCharacterId(id)) {
      setChampionId(resolveChampionCharacterId());
    }
    setChampionOpen(false);
  }

  const championEmb = getEmbodiment(championId);
  const championName = championEmb ? championEmb.name : 'Hulk';

  const gameRef = useRef(null);
  const sfxRef = useRef(null);
  const popupId = useRef(0);
  const battleChannelRef = useRef(null);
  const battleTimerRef = useRef(null);
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  function stopBattleLink() {
    if (battleTimerRef.current) { clearInterval(battleTimerRef.current); battleTimerRef.current = null; }
    if (battleChannelRef.current) {
      try { supabase.removeChannel(battleChannelRef.current); } catch { /* already gone */ }
      battleChannelRef.current = null;
    }
  }
  useEffect(() => stopBattleLink, []);

  if (!sfxRef.current) sfxRef.current = new SoundFX();
  const sfx = sfxRef.current;

  useEffect(() => { sfx.setMuted(muted); }, [muted, sfx]);

  useEffect(() => {
    // FX system: unlock sound+haptics on the first gesture.
    const unlock = () => unlockFx();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    // The shared supabase client throws synchronously when the database
    // connection isn't configured — the promise .catch below can't see it,
    // so wrap the call itself. Solo play stays fully playable offline.
    try {
      supabase.auth.getUser().then(({ data }) => {
        const u = data?.user || null;
        setUser(u);
        const dn = u?.user_metadata?.display_name;
        if (dn) setPlayerName(String(dn).slice(0, 24));
      }).catch(() => setCloudOffline(true));
    } catch {
      setCloudOffline(true);
    }
    fetchTopScores(10).then(({ scores }) => { setHall(scores); setHallLoading(false); });
  }, []);

  function popup(text, color) {
    const id = ++popupId.current;
    setPopups((p) => [...p, { id, text, color, x: 15 + Math.random() * 60 }]);
    setTimeout(() => setPopups((p) => p.filter((x) => x.id !== id)), 1300);
  }

  function startGame(nextMode, nextMatch = null) {
    sfx.ensure();
    sfx.horn();
    // Fullscreen 3D world on entering the pit (no button).
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* iOS Safari */ }
    stopBattleLink();
    const selfCharacterId = resolveSurfaceCharacterId('colosseum');
    const g = new ColosseumGame(nextMode, {
      championId,
      playerCharacterId: selfCharacterId,
      selfId: user?.id || null,
      selfName: playerNameRef.current,
      // Boss mode already embodies the rival as champion; the
      // free-for-all seats battle in arena bouts.
      roster: nextMode === 'boss' ? [] : (nextMatch?.roster || []),
    });
    gameRef.current = g;
    setMode(nextMode);
    setMatch(nextMatch);
    setResult(null);
    setSaved(false);
    setSaving(false);
    setRoomBoard([]);
    // Live link to seated human rivals in this room, if any.
    if (nextMatch?.room?.room_code && user?.id) {
      try {
        const ch = supabase.channel(`colosseum-battle:${nextMatch.room.room_code}`, {
          config: { broadcast: { self: false } },
        });
        ch.on('broadcast', { event: 'state' }, ({ payload }) => {
          if (payload && payload.id !== user.id) g.applyRemoteState(payload);
        });
        ch.on('broadcast', { event: 'hit' }, ({ payload }) => {
          if (payload && payload.targetId === user.id) g.applyRemoteHit(payload.fromId);
        });
        ch.subscribe();
        battleChannelRef.current = ch;
        const sendState = () => {
          try {
            ch.send({
              type: 'broadcast', event: 'state',
              payload: {
                id: user.id, name: playerNameRef.current,
                characterId: selfCharacterId,
                x: g.player.x, z: g.player.z, heading: g.player.heading,
                score: g.score, kills: g.kills, hearts: g.hearts,
                alive: !g.over || g.overReason !== 'fallen',
              },
            });
          } catch { /* link down: rivals read link-lost, honestly */ }
        };
        sendState();
        battleTimerRef.current = setInterval(sendState, 200);
      } catch { /* realtime unavailable: human seats read waiting */ }
    }
    g.onEvent((type, payload = {}) => {
      // The bespoke arena SoundFX stays (crowd, announcer, sword work is its
      // identity); central FX pairs are layered for haptic-matched feedback.
      if (type === 'strike') { sfx.strike(); fx.hit(); }
      else if (type === 'kill') {
        sfx.kill(payload.combo);
        if (payload.combo >= 3) fx.levelUp(); // hot streak: arpeggio + buzz
        else fx.hit();
      } else if (type === 'finish') {
        sfx.finish();
        fx.gameWin(); // match finished: full fanfare
        popup(`FINISH! +${payload.points}`, '#fde047');
      } else if (type === 'kill' && payload.combo >= 3) {
        popup(`COMBO x${Math.min(payload.combo, 8)}`, '#5eead4');
      } else if (type === 'hurt') { sfx.hurt(); fx.hit(); }
      else if (type === 'shockwave') { sfx.inject(); fx.boost(); }
      else if (type === 'enrage') { sfx.enrage(); popup('THE CHAMPION RAGES', '#ef4444'); }
      else if (type === 'breach') { /* crowd gasp could go here */ }
      else if (type === 'remoteHit') {
        // Our strike (or our AI's) landed on a live player:
        // the hit travels to their client, which applies it.
        const ch = battleChannelRef.current;
        if (ch && user?.id) {
          try {
            ch.send({ type: 'broadcast', event: 'hit', payload: { targetId: payload.targetId, fromId: user.id } });
          } catch { /* link down */ }
        }
        popup('HIT!', '#2dd4bf');
      }
      else if (type === 'combatantDown') popup(`${payload.name} DOWN`, payload.kind === 'human' ? '#2dd4bf' : '#f59e0b');
      else if (type === 'over') onGameOver(g, nextMatch, payload);
      else if (type === 'ui') setSnap(g.snapshot());
    });
    setSnap(g.snapshot());
    setScreen('game');
  }

  function onGameOver(g, m, payload) {
    sfx.buzzer();
    const champion = g.enemies.find((e) => e.type === 'champion');
    const bossVictory = g.mode === 'boss' && payload.reason === 'championFallen';
    const res = {
      score: g.score,
      kills: g.kills,
      finishes: g.finishes,
      bestCombo: g.bestCombo,
      reason: payload.reason,
      bossMode: g.mode === 'boss',
      bossVictory,
      bossHpLeft: champion ? champion.hp : null,
      standings: payload.standings || (g.combatants.length ? g.standings() : null),
      room: m?.room || null,
    };
    setResult(res);
    if (res.room) {
      fetchRoomScores(res.room.room_code, 10).then(({ scores }) => setRoomBoard(scores));
    }
    // Achievements: a bout is won by surviving the timer ('time') or
    // slaying the champion ('championFallen'); falling ('fallen') is a loss.
    const STREAK_KEY = 'olympus:achievements:streak:colosseum';
    if (payload.reason === 'time' || payload.reason === 'championFallen') {
      award('colosseum-first-victory');
      try {
        const streak = (Number(localStorage.getItem(STREAK_KEY)) || 0) + 1;
        localStorage.setItem(STREAK_KEY, String(streak));
        if (streak >= 5) award('colosseum-undefeated');
      } catch { /* private mode: streak just doesn't persist */ }
    } else {
      try { localStorage.setItem(STREAK_KEY, '0'); } catch { /* private mode */ }
    }
  }

  function quitToMenu() {
    stopBattleLink();
    gameRef.current = null;
    setMatch(null);
    setResult(null);
    setScreen('menu');
    setHallLoading(true);
    fetchTopScores(10).then(({ scores }) => { setHall(scores); setHallLoading(false); });
  }

  async function handleSave() {
    if (!gameRef.current || saving || saved) return;
    setSaving(true);
    const { ok } = await submitScore({
      playerName,
      score: gameRef.current.score,
      mode,
      roomCode: result?.room?.room_code,
    });
    setSaving(false);
    if (ok) {
      setSaved(true);
      fetchTopScores(10).then(({ scores }) => setHall(scores));
      if (result?.room) {
        fetchRoomScores(result.room.room_code, 10).then(({ scores }) => setRoomBoard(scores));
      }
    }
  }

  const g = gameRef.current;
  const championSnap = snap?.enemies?.find((e) => e.type === 'champion');

  return (
    <div className="relative min-h-dvh bg-[#0a0a10] text-white flex flex-col" style={{ fontFamily: 'system-ui, sans-serif' }}>
      {/* ARES interior art: page backdrop behind menus (never over gameplay) */}
      <AresBackdrop src="/images/colosseum/colosseum-bg.webp" strength={0.38} />
      {screen === 'menu' && (
        <main className="relative flex-1 flex flex-col items-center px-5 py-8 max-w-xl mx-auto w-full">
          <div className="w-full flex justify-start mb-4"><BackButton label="Launcher" /></div>
          <div className="w-full">
            <AresHeader
              src="/images/colosseum/colosseum-bg.webp"
              title="COLOSSEUM"
              subtitle="Battle · Competition · Defense"
              icon="sword"
            />
          </div>
          <p className="text-white/60 text-center mt-2 mb-8">
            Sixty seconds in the pit. Fighters from the character list pour
            through the gates — move with the joystick and strike with ATTACK (or tap a fighter). Chain kills
            for combos, finish the wounded for double glory.
          </p>

          {cloudOffline && (
            <div className="w-full mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-400/40 text-amber-200 text-sm text-center">
              Cloud features are offline — this page needs the database connection.
              Solo play still works; score saving and multiplayer are unavailable.
            </div>
          )}

          <div className="w-full space-y-3">
            <AresButton
              icon="sword"
              tone="gold"
              onClick={() => startGame('arena')}
              className="w-full min-h-[60px] text-base"
            >
              <span className="flex flex-col items-center leading-tight">
                <span>ENTER THE PIT</span>
                <span className="block text-[11px] font-normal normal-case tracking-normal opacity-80">60 seconds · endless waves</span>
              </span>
            </AresButton>
            <AresButton
              icon="crown"
              tone="crimson"
              onClick={() => startGame('boss')}
              className="w-full min-h-[60px] text-base"
            >
              <span className="flex flex-col items-center leading-tight">
                <span>CHALLENGE THE CHAMPION</span>
                <span className="block text-[11px] font-normal normal-case tracking-normal opacity-80">Face {championName}, the Undying Champion</span>
              </span>
            </AresButton>
          </div>

          {/* WAVE 3 — boss select: choose who stands as champion */}
          <div className="w-full mt-8">
            <h2 className="text-sm font-bold tracking-widest text-white/50 mb-3">THE CHAMPION</h2>
            <button
              type="button"
              aria-expanded={championOpen}
              onClick={() => setChampionOpen((v) => !v)}
              className="w-full flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 px-4 py-3 text-left min-h-[60px]"
            >
              {championEmb && championEmb.preview ? (
                <img src={championEmb.preview} alt="" className="w-10 h-10 rounded-lg object-cover" />
              ) : null}
              <span className="flex-1">
                <span className="block font-bold">{championName}</span>
                <span className="block text-xs text-white/50">
                  {championId === DEFAULT_CHAMPION_ID
                    ? 'Reigning by default — tap to choose your rival'
                    : 'Stands as the Undying Champion in boss mode'}
                </span>
              </span>
              <span aria-hidden="true" className="text-white/60">{championOpen ? '▴' : '▾'}</span>
            </button>
            {championOpen && (
              <div className="mt-3 rounded-2xl bg-black/40 border border-white/10 p-3">
                <button
                  type="button"
                  onClick={() => chooseChampion(null)}
                  className="w-full text-left rounded-lg px-3 py-2 mb-2 bg-white/5 border border-white/10 text-sm min-h-[44px]"
                >
                  Reset to default — <b>Hulk</b>
                </button>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {listEmbodiments().map((e) => (
                    <CharacterToken
                      key={e.id}
                      embodiment={e}
                      variant="token"
                      size={52}
                      selected={championId === e.id}
                      onClick={() => chooseChampion(e.id)}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-white/40 mt-2">
                  The champion keeps the Undying Champion&apos;s strength — only the fighter changes.
                </p>
              </div>
            )}
          </div>

          <div className="w-full mt-8">
            <h2 className="text-sm font-bold tracking-widest text-white/50 mb-3">OASIS MULTIPLAYER</h2>
            <p className="text-white/50 text-sm mb-3">
              Seated players and AI rivals battle each other in the same pit for the
              60 seconds — AI seats are labelled AI, player seats are live-linked.
            </p>
            {cloudOffline ? (
              <p className="text-white/40 text-sm">
                Multiplayer needs the database connection — it&apos;s unavailable right now.
              </p>
            ) : (
              <OasisLobby
                gameSlug="colosseum"
                supabase={supabase}
                userId={user?.id || null}
                callsign={playerName}
                stats={{}}
                onLaunch={(m) => startGame(m.mode === 'boss' ? 'boss' : 'arena', m)}
                onExit={() => {}}
              />
            )}
          </div>

          <div className="w-full mt-8">
            <h2 className="text-sm font-bold tracking-widest text-white/50 mb-3">HALL OF CHAMPIONS</h2>
            {hallLoading ? (
              <AresLoader label="SUMMONING CHAMPIONS" />
            ) : hall.length === 0 ? (
              <AresEmpty title="NO LEGENDS YET" hint="Be the first to carve your name into the stone." />
            ) : (
              <AresPanel className="p-2">
                <ol className="space-y-1">
                  {hall.map((s, i) => (
                    <li key={s.id} className="flex justify-between items-center text-sm rounded-lg px-3 py-2">
                      <span className="text-white/70 flex items-center gap-2">
                        {i === 0 && <AresIcon name="crown" className="h-4 w-4" style={{ color: ARES.gold }} />}
                        {i + 1}. {s.player_name}
                      </span>
                      <span className="font-bold" style={{ color: ARES.goldSoft }}>{s.score.toLocaleString()}</span>
                    </li>
                  ))}
                </ol>
              </AresPanel>
            )}
          </div>

          <AresButton
            icon="help"
            tone="ghost"
            onClick={() => setShowHow((v) => !v)}
            className="mt-8"
          >
            {showHow ? 'Hide the rules' : 'How to play'}
          </AresButton>
          {showHow && (
            <AresPanel className="w-full mt-2 p-4">
              <div className="text-sm text-white/70 space-y-2">
              <p>👆 <b>Tap a fighter</b> to strike. Every spawn is a character from the character list; Shade takes 2 hits, Swift 1 (but fast), Brute 4. Drag to look around the arena.</p>
              <p>💛 A gladiator flashing gold is <b>staggered</b> — strike now for a <b>finishing move: double glory</b>.</p>
              <p>🔥 Kills within 3 seconds chain a <b>combo</b>, up to 8× glory.</p>
              <p>⚡ Every kill charges your <b>Injector</b>. When full, unleash a shockwave that wounds everything.</p>
              <p>🛡️ Gladiators that reach the center cost you a heart. You have 3.</p>
              <p>👑 The Undying Champion has huge health and <b>enrages below 25%</b> — her breakthroughs cost 2 hearts.</p>
              </div>
            </AresPanel>
          )}

          <a href="/colosseum/accord" className="mt-6 text-xs text-white/40 underline min-h-[44px] flex items-center">
            The Accord — terms & privacy
          </a>
        </main>
      )}

      {screen === 'game' && g && (
        <div className="relative flex-1 flex flex-col">
          <div className="absolute inset-0">
            <Pit game={g} snap={snap || g.snapshot()} championId={championId} playerCharacterId={playerCharId || resolveSurfaceCharacterId('colosseum')} />
          </div>

          {/* HUD — plain circle orbs/pills, no rectangles, clear
              of the universal columns and the top-centre STATS
              panel (Dec 26 screenshot: only timer/hearts/STATS/
              sound/pause showed, overlapping). Glory+time stack
              left under the top row; hearts/sound/pause right
              column below INFO, above PACK. */}
          <div className="absolute left-[14px] top-[118px] flex flex-col gap-2 pointer-events-none z-20">
            <div className="w-14 h-14 rounded-full bg-black/55 backdrop-blur border border-amber-300/70 flex flex-col items-center justify-center">
              <span className="text-sm font-black text-amber-300 leading-none">{(snap?.score ?? 0).toLocaleString()}</span>
              <span className="text-[7px] tracking-widest text-white/60">GLORY</span>
            </div>
            <div className="w-14 h-14 rounded-full bg-black/55 backdrop-blur border border-white/40 flex flex-col items-center justify-center">
              <span className="text-base font-black leading-none">{fmtTime(snap?.timeLeft ?? ROUND_SECONDS)}</span>
              <span className="text-[7px] tracking-widest text-white/60">TIME</span>
            </div>
          </div>
          <div className="absolute right-[14px] top-[80px] flex flex-col gap-2 items-center z-20">
            <div className="h-11 px-2 rounded-full bg-black/55 backdrop-blur border border-white/25 flex items-center text-sm pointer-events-none">
              {'❤️'.repeat(snap?.hearts ?? 3)}{'🖤'.repeat(Math.max(0, 3 - (snap?.hearts ?? 3)))}
            </div>
            <button onClick={() => setMuted((m) => !m)} className="w-11 h-11 rounded-full bg-black/55 backdrop-blur text-zinc-200 flex items-center justify-center border border-zinc-500" aria-label={muted ? 'Unmute' : 'Mute'}>
              <AresIcon name={muted ? 'mute' : 'sound'} className="h-5 w-5" />
            </button>
            <button onClick={() => g.togglePause()} className="w-11 h-11 rounded-full bg-black/55 backdrop-blur text-zinc-200 flex items-center justify-center border border-zinc-500" aria-label="Pause">
              <AresIcon name="pause" className="h-5 w-5" />
            </button>
          </div>

          {/* battle standings: seated players + AI, honest labels */}
          {snap?.battle?.active && (
            <div className="absolute left-[14px] top-[252px] z-20 pointer-events-none flex flex-col gap-1 max-w-[170px]">
              {snap.battle.standings.map((row) => (
                <div key={row.id} className="rounded-full bg-black/55 backdrop-blur border border-white/20 px-2.5 py-1 text-[10px] leading-tight flex items-center gap-1.5">
                  <span className={row.kind === 'human' ? 'text-teal-300 font-black' : row.kind === 'ai' ? 'text-amber-300 font-black' : 'text-white font-black'}>
                    {row.label}
                  </span>
                  <span className="truncate text-white/80">{row.name}</span>
                  <span className="ml-auto font-bold text-amber-200">{row.score.toLocaleString()}</span>
                  {row.kind === 'human' && !row.linked && <span className="text-white/50">waiting for link</span>}
                  {row.kind === 'human' && row.linkLost && <span className="text-red-300">link lost</span>}
                  {!row.alive && <span className="text-white/50">down</span>}
                </div>
              ))}
            </div>
          )}

          {/* combo badge */}
          {snap && snap.combo >= 2 && (
            <div className="absolute top-24 left-1/2 -translate-x-1/2 pointer-events-none">
              <div className="bg-teal-500/80 rounded-full px-4 py-1 font-black text-sm animate-pulse">
                COMBO x{Math.min(snap.combo, 8)}
              </div>
            </div>
          )}

          {/* boss HP bar */}
          {mode === 'boss' && championSnap && (
            <div className="absolute top-40 left-1/2 -translate-x-1/2 w-64 pointer-events-none">
              <div className="text-center text-xs font-bold tracking-widest text-red-300 mb-1">
                {championName.toUpperCase()} · THE UNDYING CHAMPION
              </div>
              <div className="h-3 bg-black/60 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${championSnap.enraged ? 'bg-red-500 animate-pulse' : 'bg-gradient-to-r from-red-500 to-orange-400'}`}
                  style={{ width: `${(championSnap.hp / championSnap.maxHp) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* injector */}
          <div className="absolute bottom-[96px] right-[98px] z-20">
            <button
              onClick={() => g.inject()}
              disabled={!(snap?.injectorReady)}
              className={`w-14 h-14 rounded-full font-black text-xs tracking-wide border-2 flex flex-col items-center justify-center gap-0.5 ${
                snap?.injectorReady
                  ? 'bg-teal-500 border-teal-200 text-black animate-pulse active:scale-95'
                  : 'bg-black/50 border-white/20 text-white/50'
              }`}
            >
              <AresIcon name="zap" className="h-5 w-5" />
              <span>{snap?.injector ?? 0}/{INJECTOR_MAX}</span>
            </button>
          </div>

          {/* Universal fighting controls (Dec 26): joystick moves
              the gladiator, ATTACK strikes nearest, JUMP hops,
              CHARACTER orb picks the fighter. Plain circle orbs. */}
          {!result && !snap?.paused && (
            <ControlsCore
              world="colosseum"
              accent="#f59e0b"
              fireLabel="ATTACK"
              onMove={(x, y) => g.setMove(x, y)}
              onJump={() => g.jump()}
              onFire={() => g.attackNearest()}
              onCharacterPick={(id) => setPlayerCharId(id)}
              hint="Joystick moves · ATTACK strikes · tap a fighter to strike"
            />
          )}

          {/* popups */}
          {popups.map((p) => (
            <div
              key={p.id}
              className="absolute top-1/3 font-black text-2xl pointer-events-none animate-bounce"
              style={{ left: `${p.x}%`, color: p.color, textShadow: '0 2px 8px black' }}
            >
              {p.text}
            </div>
          ))}

          {/* pause overlay */}
          {snap?.paused && !result && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-4 z-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage: `url('${ARES.panelTile}')`,
                  backgroundSize: '512px 512px',
                  opacity: 0.18,
                }}
              />
              <h2 className="relative text-3xl font-black tracking-widest">PAUSED</h2>
              <AresButton icon="play" tone="gold" onClick={() => g.togglePause()} className="relative">
                RESUME
              </AresButton>
              <AresButton icon="home" tone="ghost" onClick={quitToMenu} className="relative">
                QUIT TO MENU
              </AresButton>
            </div>
          )}

          {/* game over */}
          {result && (
            <div className="absolute inset-0 bg-black/85 overflow-y-auto z-10">
              <div className="min-h-full flex flex-col items-center justify-center px-5 py-8 max-w-md mx-auto">
                <h2 className="text-4xl font-black tracking-widest text-center mb-1">
                  {result.bossMode
                    ? result.bossVictory ? '👑 CHAMPION SLAIN' : '💀 THE CHAMPION PREVAILS'
                    : result.reason === 'fallen' ? '💀 FALLEN' : '⏱️ TIME'}
                </h2>
                <p className="text-white/60 text-sm mb-6 text-center">
                  {result.bossMode && result.bossVictory
                    ? 'The crowd roars your name. The pit is yours.'
                    : result.bossMode
                      ? 'She stands undefeated. Train, and return.'
                      : result.reason === 'fallen'
                        ? 'The pit claims another.'
                        : 'The sands settle.'}
                </p>
                <div className="text-5xl font-black text-amber-300 mb-1">
                  {result.score.toLocaleString()}
                </div>
                <div className="text-xs tracking-widest text-white/50 mb-6">GLORY</div>

                <div className="grid grid-cols-3 gap-2 w-full mb-6">
                  <AresPanel className="p-3 text-center">
                    <div className="text-xl font-bold">{result.kills}</div>
                    <div className="text-[10px] text-white/50 tracking-widest">KILLS</div>
                  </AresPanel>
                  <AresPanel className="p-3 text-center">
                    <div className="text-xl font-bold text-yellow-300">{result.finishes}</div>
                    <div className="text-[10px] text-white/50 tracking-widest">FINISHES</div>
                  </AresPanel>
                  <AresPanel className="p-3 text-center">
                    <div className="text-xl font-bold text-teal-300">x{Math.min(result.bestCombo, 8)}</div>
                    <div className="text-[10px] text-white/50 tracking-widest">BEST COMBO</div>
                  </AresPanel>
                </div>

                {/* battle standings at the timeout */}
                {result.standings && (
                  <div className="w-full rounded-2xl p-4 mb-4 bg-white/5 border border-white/10">
                    <div className="text-xs tracking-widest text-white/50 mb-2">
                      {result.reason === 'time' ? 'TIME — FINAL STANDINGS' : 'FINAL STANDINGS'}
                    </div>
                    <ol className="space-y-1">
                      {result.standings.map((row, i) => (
                        <li key={row.id} className="flex items-center gap-2 text-sm rounded-lg px-3 py-2 bg-black/30">
                          <span className="text-white/50">{i + 1}.</span>
                          <span className={row.kind === 'human' ? 'text-teal-300 font-black text-[10px]' : row.kind === 'ai' ? 'text-amber-300 font-black text-[10px]' : 'text-white font-black text-[10px]'}>
                            {row.label}
                          </span>
                          <span className="flex-1 truncate">{row.name}{i === 0 ? ' 🏆' : ''}</span>
                          <span className="text-white/50 text-xs">{row.kills} kills{row.alive ? '' : ' · down'}</span>
                          <span className="font-bold text-amber-200">{row.score.toLocaleString()}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="text-[11px] text-white/40 mt-2">
                      Players and AI battled in the same pit. AI glory was earned in the fight, never simulated.
                    </p>
                  </div>
                )}

                {/* party room board */}
                {result.room && (
                  <div className="w-full mb-4">
                    <div className="text-xs tracking-widest text-white/50 mb-2">
                      PARTY ROOM {result.room.room_code} — shared leaderboard
                    </div>
                    {roomBoard.length === 0 ? (
                      <AresEmpty title="NO ROOM SCORES YET" hint="Save your glory to start this room's board." />
                    ) : (
                      <AresPanel className="p-2">
                        <ol className="space-y-1">
                          {roomBoard.map((s, i) => (
                            <li key={s.id} className="flex justify-between text-sm rounded-lg px-3 py-2">
                              <span className="text-white/70">{i + 1}. {s.player_name}</span>
                              <span className="font-bold" style={{ color: ARES.goldSoft }}>{s.score.toLocaleString()}</span>
                            </li>
                          ))}
                        </ol>
                      </AresPanel>
                    )}
                  </div>
                )}

                {/* save */}
                {!saved ? (
                  <div className="w-full flex gap-2 mb-4">
                    <input
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value.slice(0, 24))}
                      placeholder="Your gladiator name"
                      maxLength={24}
                      className="flex-1 min-h-[52px] rounded-2xl bg-white/10 px-4 text-white placeholder:text-white/30 outline-none"
                    />
                    <AresButton
                      icon="save"
                      tone="gold"
                      onClick={handleSave}
                      disabled={saving}
                      className="shrink-0"
                    >
                      {saving ? 'SAVING…' : 'SAVE'}
                    </AresButton>
                  </div>
                ) : (
                  <p className="text-teal-300 text-sm mb-4">✓ Glory recorded in the Hall of Champions</p>
                )}

                <div className="w-full space-y-2">
                  <AresButton icon="sword" tone="gold" onClick={() => startGame(mode, match)} className="w-full">
                    FIGHT AGAIN
                  </AresButton>
                  <AresButton icon="home" tone="ghost" onClick={quitToMenu} className="w-full">
                    MAIN MENU
                  </AresButton>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      <div aria-hidden="true" className="player-clear" />
      <AchievementBanner
        achievementKey={celebrateKey}
        show={!!celebrateKey}
        onDismiss={() => setCelebrateKey(null)}
      />
    </div>
  );
}
